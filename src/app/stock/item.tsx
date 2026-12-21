import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { EmojiPicker } from '../../components/EmojiPicker';
import { Body, Button, Chip, Input, Label, Loading, Screen } from '../../components/ui';
import { parseNum, UNITS, type StockItem, type Supplier, type Unit } from '../../lib/stock';
import { errorMessage, supabase } from '../../lib/supabase';
import { useCompany } from '../../providers/CompanyProvider';

const num = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','));

/** Création / modification d'un produit en stock. */
export default function StockItemForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { company } = useCompany();
  const [loading, setLoading] = useState(!!id);
  const [busy, setBusy] = useState(false);
  const [suppliers, setSuppliers] = useState<Pick<Supplier, 'id' | 'name'>[]>([]);
  const [cats, setCats] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('');
  const [category, setCategory] = useState('');
  const [unit, setUnit] = useState<Unit>('kg');
  const [qty, setQty] = useState('');
  const [min, setMin] = useState('');
  const [par, setPar] = useState('');
  const [price, setPrice] = useState('');
  const [supplier, setSupplier] = useState<string | null>(null);
  const [location, setLocation] = useState('');
  const [barcode, setBarcode] = useState('');

  useEffect(() => {
    (async () => {
      const [s, c] = await Promise.all([
        supabase.from('suppliers').select('id, name').eq('company_id', company!.id).order('name'),
        supabase.from('stock_items').select('category').eq('company_id', company!.id),
      ]);
      setSuppliers((s.data ?? []) as Pick<Supplier, 'id' | 'name'>[]);
      setCats([...new Set((c.data ?? []).map((x) => x.category as string).filter(Boolean))].sort());
      if (id) {
        const { data } = await supabase.from('stock_items').select('*').eq('id', id).single();
        const i = data as StockItem;
        setName(i.name); setEmoji(i.emoji); setCategory(i.category); setUnit(i.unit); setQty(num(i.quantity)); setMin(num(i.min_quantity));
        setPar(num(i.par_quantity)); setPrice(num(i.price)); setSupplier(i.supplier_id); setLocation(i.location); setBarcode(i.barcode);
        setLoading(false);
      }
    })();
  }, [id, company]);

  async function save() {
    const fields = {
      name: name.trim(), emoji, category: category.trim(), unit, min_quantity: parseNum(min) ?? 0, par_quantity: parseNum(par),
      price: parseNum(price), supplier_id: supplier, location: location.trim(), barcode: barcode.trim(),
    };
    setBusy(true);
    try {
      if (id) {
        const { error } = await supabase.from('stock_items').update(fields).eq('id', id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('stock_items').insert({ ...fields, company_id: company!.id }).select('id').single();
        if (error) throw error;
        const q = parseNum(qty) ?? 0;
        if (q > 0) await supabase.from('stock_movements').insert({ company_id: company!.id, item_id: data.id, kind: 'inventaire', quantity: q, note: 'Stock initial' });
      }
      router.back();
    } catch (e) { Alert.alert('Erreur', errorMessage(e)); } finally { setBusy(false); }
  }

  function remove() {
    Alert.alert('Supprimer ce produit ?', 'Son historique de mouvements sera aussi supprimé.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
        const { error } = await supabase.from('stock_items').delete().eq('id', id!);
        if (error) return Alert.alert('Erreur', errorMessage(error));
        router.dismissTo('/stock');
      } },
    ]);
  }

  if (loading) return <Loading />;
  return (
    <Screen>
      <Stack.Screen options={{ title: id ? 'Modifier le produit' : 'Nouveau produit' }} />
      <Input label="Nom du produit" placeholder="Farine T55, Beurre AOP, Raccord cuivre…" value={name} onChangeText={setName} />
      <EmojiPicker value={emoji} name={name} onChange={setEmoji} />
      <Input label="Catégorie (facultatif)" placeholder="Épicerie, Crèmerie, Fruits, Emballages…" value={category} onChangeText={setCategory} />
      {cats.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {cats.map((k) => <Chip key={k} label={k} active={category === k} onPress={() => setCategory(k)} />)}
        </View>
      ) : null}
      <Label>Unité</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {UNITS.map((u) => <Chip key={u} label={u} active={unit === u} onPress={() => setUnit(u)} />)}
      </View>
      {!id ? <Input label={`Quantité en stock (${unit})`} keyboardType="decimal-pad" placeholder="0" value={qty} onChangeText={setQty} /> : (
        <Body muted style={{ fontSize: 13 }}>La quantité en stock se modifie depuis la fiche du produit (entrée, sortie, perte, inventaire), pour garder l'historique.</Body>
      )}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Input label={`Seuil d'alerte (${unit})`} keyboardType="decimal-pad" placeholder="Ex. 5" value={min} onChangeText={setMin} /></View>
        <View style={{ flex: 1 }}><Input label={`Stock idéal (${unit})`} keyboardType="decimal-pad" placeholder="Ex. 25" value={par} onChangeText={setPar} /></View>
      </View>
      <Body muted style={{ fontSize: 13 }}>Sous le seuil, les responsables sont alertés. La quantité à recommander est calculée pour revenir au stock idéal.</Body>
      <Input label={`Prix par ${unit} en € (facultatif)`} keyboardType="decimal-pad" placeholder="Ex. 0,90" value={price} onChangeText={setPrice} />
      <Label>Fournisseur (facultatif)</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label="Aucun" active={!supplier} onPress={() => setSupplier(null)} />
        {suppliers.map((s) => <Chip key={s.id} label={s.name} active={supplier === s.id} onPress={() => setSupplier(s.id)} />)}
        <Chip label="+ Ajouter" onPress={() => router.push('/stock/suppliers')} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Input label="Emplacement" placeholder="Réserve, chambre froide…" value={location} onChangeText={setLocation} /></View>
        <View style={{ flex: 1 }}><Input label="Code-barres / réf." value={barcode} onChangeText={setBarcode} /></View>
      </View>
      <Button title="Enregistrer" onPress={save} loading={busy} disabled={!name.trim()} />
      {id ? <Button variant="danger" icon="trash-outline" title="Supprimer le produit" onPress={remove} /> : null}
    </Screen>
  );
}
