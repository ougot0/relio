import { Ionicons } from '@expo/vector-icons';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, Text, View } from 'react-native';
import { Body, Button, Card, Chip, Input, Label, Screen } from '../../components/ui';
import { showActionSheet } from '../../lib/dialog';
import { pickImage } from '../../lib/pickers';
import { fmtNum, parseNum, UNITS, type StockItem } from '../../lib/stock';
import { normName, toScanLines, type ScanLine } from '../../lib/stockScan';
import { errorMessage, supabase } from '../../lib/supabase';
import { useCompany } from '../../providers/CompanyProvider';
import { useColors } from '../../theme';

type Ref = Pick<StockItem, 'id' | 'name' | 'unit' | 'price'>;

const ERRORS: Record<string, string> = {
  not_configured: 'Le scan photo n\'est pas encore activé pour Relio (clé du service d\'analyse manquante).',
  forbidden: 'Seuls les responsables du stock peuvent utiliser le scan.',
  unreadable: 'La photo n\'a pas pu être lue. Réessayez avec une photo plus nette et bien cadrée.',
  too_large: 'La photo est trop lourde.',
  busy: 'Le service est très sollicité. Réessayez dans une minute.',
  bad_key: 'La clé du service d\'analyse est refusée. Vérifiez-la dans Supabase.',
  no_credit: 'Le crédit du service d\'analyse est épuisé.',
};

/** Scan photo : bon de livraison, facture ou étagère → produits et quantités ajoutés au stock. */
export default function StockScan() {
  const { company } = useCompany();
  const c = useColors();
  const [items, setItems] = useState<Ref[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lines, setLines] = useState<ScanLine[] | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    supabase.from('stock_items').select('id, name, unit, price').eq('company_id', company!.id).order('name')
      .then(({ data }) => setItems((data ?? []) as Ref[]));
  }, [company]);

  async function scan(camera: boolean) {
    const p = await pickImage(camera);
    if (!p) return;
    setBusy(true); setLines(null); setNote('');
    try {
      const portrait = (p.height ?? 0) > (p.width ?? 0);
      const big = Math.max(p.width ?? 9999, p.height ?? 9999) > 1568;
      const img = await manipulateAsync(p.uri, big ? [{ resize: portrait ? { height: 1568 } : { width: 1568 } }] : [],
        { compress: 0.8, format: SaveFormat.JPEG, base64: true });
      setPhoto(img.uri);
      const { data, error } = await supabase.functions.invoke('scan-stock', {
        body: { company_id: company!.id, image: img.base64, media_type: 'image/jpeg' },
      });
      if (error) {
        let code = '';
        try { code = (await (error as { context?: Response }).context?.json())?.error ?? ''; } catch { /* réponse non JSON */ }
        throw new Error(ERRORS[code] ?? 'L\'analyse a échoué. Vérifiez votre connexion et réessayez.');
      }
      const found = toScanLines(data, items);
      setLines(found);
      setNote(String((data as { note?: string })?.note ?? ''));
    } catch (e) {
      Alert.alert('Scan photo', errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const set = (key: string, patch: Partial<ScanLine>) => setLines((l) => l?.map((x) => (x.key === key ? { ...x, ...patch } : x)) ?? null);

  function chooseItem(l: ScanLine) {
    const n = normName(l.name).split(' ').filter((w) => w.length > 2);
    const near = [...items].sort((a, b) => {
      const s = (i: Ref) => n.filter((w) => normName(i.name).includes(w)).length;
      return s(b) - s(a) || a.name.localeCompare(b.name);
    }).slice(0, 8);
    showActionSheet({ title: l.name, options: ['Nouveau produit', ...near.map((i) => `Ajouter à « ${i.name} »`), 'Annuler'], cancelButtonIndex: near.length + 1 }, (i) => {
      if (i === 0) set(l.key, { itemId: null });
      else if (i <= near.length) set(l.key, { itemId: near[i - 1].id, unit: (near[i - 1].unit as ScanLine['unit']) ?? l.unit });
    });
  }

  function chooseUnit(l: ScanLine) {
    showActionSheet({ title: 'Unité', options: [...UNITS, 'Annuler'], cancelButtonIndex: UNITS.length }, (i) => {
      if (i < UNITS.length) set(l.key, { unit: UNITS[i] });
    });
  }

  async function save() {
    const chosen = (lines ?? []).filter((l) => l.include && l.quantity > 0 && l.name.trim());
    if (!chosen.length) return;
    setSaving(true);
    try {
      for (const l of chosen) {
        let id = l.itemId;
        if (!id) {
          const { data, error } = await supabase.from('stock_items')
            .insert({ company_id: company!.id, name: l.name.trim().slice(0, 80), unit: l.unit, quantity: 0, price: l.price })
            .select('id').single();
          if (error) throw error;
          id = data.id as string;
        } else if (l.price != null && items.find((i) => i.id === id)?.price == null) {
          await supabase.from('stock_items').update({ price: l.price }).eq('id', id);
        }
        const { error } = await supabase.from('stock_movements')
          .insert({ company_id: company!.id, item_id: id, kind: 'entree', quantity: l.quantity, note: 'Scan photo' });
        if (error) throw error;
      }
      Alert.alert('Stock mis à jour', `${chosen.length} produit${chosen.length > 1 ? 's' : ''} ajouté${chosen.length > 1 ? 's' : ''} au stock.`);
      router.back();
    } catch (e) {
      Alert.alert('Erreur', errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const count = (lines ?? []).filter((l) => l.include).length;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Scanner le stock' }} />
      <Body muted>Prenez en photo un bon de livraison, une facture ou une étagère. Relio repère les produits et les quantités ; vous vérifiez avant l'ajout au stock.</Body>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button icon="camera-outline" title="Prendre une photo" onPress={() => scan(true)} disabled={busy || saving} /></View>
        <View style={{ flex: 1 }}><Button variant="secondary" icon="images-outline" title="Choisir" onPress={() => scan(false)} disabled={busy || saving} /></View>
      </View>

      {photo ? <Image source={{ uri: photo }} style={{ width: '100%', height: 180, borderRadius: 12, backgroundColor: c.card }} resizeMode="contain" /> : null}
      {busy ? (
        <Card style={{ alignItems: 'center', gap: 8 }}>
          <ActivityIndicator color={c.text} />
          <Body muted>Analyse de la photo… (quelques secondes)</Body>
        </Card>
      ) : null}
      {note ? <Body muted>{note}</Body> : null}
      {lines && !lines.length && !busy ? <Body muted>Aucun produit reconnu sur cette photo.</Body> : null}

      {lines?.length ? <Label>{`${lines.length} produit${lines.length > 1 ? 's' : ''} trouvé${lines.length > 1 ? 's' : ''}`}</Label> : null}
      {lines?.map((l) => {
        const target = items.find((i) => i.id === l.itemId);
        return (
          <Card key={l.key} style={{ gap: 8, opacity: l.include ? 1 : 0.5 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: l.include }} accessibilityLabel={`Inclure ${l.name}`}
                onPress={() => set(l.key, { include: !l.include })} hitSlop={8}>
                <Ionicons name={l.include ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={l.include ? c.text : c.muted} />
              </Pressable>
              <View style={{ flex: 1 }}><Input value={l.name} onChangeText={(t) => set(l.key, { name: t })} placeholder="Produit" maxLength={80} /></View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <View style={{ width: 96 }}>
                <Input value={fmtNum(l.quantity)} keyboardType="decimal-pad" accessibilityLabel="Quantité"
                  onChangeText={(t) => set(l.key, { quantity: parseNum(t) ?? 0 })} />
              </View>
              <Chip label={l.unit} onPress={() => chooseUnit(l)} />
              <View style={{ flex: 1 }}>
                <Input value={l.price == null ? '' : fmtNum(l.price)} keyboardType="decimal-pad" placeholder="Prix (facultatif)" accessibilityLabel="Prix unitaire"
                  onChangeText={(t) => set(l.key, { price: t.trim() ? parseNum(t) : null })} />
              </View>
            </View>
            <Pressable onPress={() => chooseItem(l)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name={target ? 'link-outline' : 'add-circle-outline'} size={16} color={c.muted} />
              <Text style={{ color: c.muted, fontSize: 13, flex: 1 }}>{target ? `Ajouté à « ${target.name} »` : 'Nouveau produit'} · modifier</Text>
            </Pressable>
          </Card>
        );
      })}
      {lines?.length ? <Button icon="checkmark-outline" title={`Ajouter au stock (${count})`} onPress={save} loading={saving} disabled={!count || busy} /> : null}
    </Screen>
  );
}
