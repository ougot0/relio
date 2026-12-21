import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, Switch, Text, View } from 'react-native';
import { FileLink, RemoteImage } from '../../components/Attachments';
import { EmojiPicker } from '../../components/EmojiPicker';
import { ListEditor } from '../../components/ListEditor';
import { Body, Button, Card, Chip, Input, Label, Loading, Screen } from '../../components/ui';
import { ALLERGENS } from '../../lib/ops';
import { uploadFile } from '../../lib/files';
import { pickDocument, pickImage } from '../../lib/pickers';
import { errorMessage, supabase } from '../../lib/supabase';
import { useCompany } from '../../providers/CompanyProvider';
import { CATEGORIES } from '../../trades';
import { useColors } from '../../theme';
import type { LibraryContent, LibraryItem } from '../../types';

export default function EditItem() {
  const params = useLocalSearchParams<{ id?: string; category?: string }>();
  const { company, memberName } = useCompany();
  const c = useColors();
  const [loading, setLoading] = useState(Boolean(params.id));
  const [category, setCategory] = useState(params.category ?? '');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState<LibraryContent>({});
  const [important, setImportant] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [remoteChange, setRemoteChange] = useState<string | null>(null);
  const base = useRef<number>(0);

  useEffect(() => {
    if (!params.id) {
      const cat = CATEGORIES[params.category ?? ''];
      if (cat?.fields) setContent({ fields: Object.fromEntries(cat.fields.map((f) => [f, ''])) });
      return;
    }
    supabase.from('library_items').select('*').eq('id', params.id).single().then(({ data }) => {
      const it = data as LibraryItem;
      setCategory(it.category); setTitle(it.title); setContent(it.content); base.current = it.version; setLoading(false);
    });
    // Détecte une modification concurrente pendant l'édition
    const ch = supabase.channel(`edit-${params.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'library_items', filter: `id=eq.${params.id}` }, (p) => {
        const it = p.new as LibraryItem;
        if (it.version !== base.current) setRemoteChange(memberName(it.updated_by));
      }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [params.id, params.category, memberName]);

  if (loading) return <Loading />;
  const cat = CATEGORIES[category];
  const has = (s: string) => cat?.sections.includes(s as never) ?? true;
  const patch = (p: Partial<LibraryContent>) => setContent((prev) => ({ ...prev, ...p }));

  async function addPhoto() {
    const f = await pickImage();
    if (!f) return;
    try { const path = await uploadFile('company-files', `${company!.id}/library`, f.uri, f.name, f.mime); patch({ photos: [...(content.photos ?? []), path] }); }
    catch (e) { Alert.alert('Erreur', errorMessage(e)); }
  }
  async function addDoc() {
    const f = await pickDocument();
    if (!f) return;
    try { const path = await uploadFile('company-files', `${company!.id}/library`, f.uri, f.name, f.mime); patch({ attachments: [...(content.attachments ?? []), { path, name: f.name, mime: f.mime }] }); }
    catch (e) { Alert.alert('Erreur', errorMessage(e)); }
  }

  function clean(): LibraryContent {
    return {
      ...content,
      ingredients: content.ingredients?.filter((i) => i.name.trim()),
      steps: content.steps?.filter((s) => s.trim()),
      checklist: content.checklist?.filter((i) => i.label.trim()),
    };
  }

  async function save() {
    setBusy(true);
    try {
      const body = { ...clean(), _important: important, _note: note.trim() || undefined };
      if (!params.id) {
        const { data, error } = await supabase.from('library_items').insert({ company_id: company!.id, category, title: title.trim(), content: body }).select('id').single();
        if (error) throw error;
        router.replace(`/item/${data.id}`);
        return;
      }
      const { data, error } = await supabase.from('library_items').update({ title: title.trim(), content: body })
        .eq('id', params.id).eq('version', base.current).select('id');
      if (error) throw error;
      if (!data?.length) {
        Alert.alert('Conflit de modification', "Cette fiche a été modifiée entre-temps. Rouvrez-la pour repartir de la dernière version (votre saisie n'a pas été enregistrée).");
        return;
      }
      router.back();
    } catch (e) {
      Alert.alert('Erreur', errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: params.id ? 'Modifier la fiche' : 'Nouvelle fiche' }} />
      {remoteChange ? (
        <Card style={{ backgroundColor: c.warning + '22', borderColor: c.warning }}>
          <Body>{remoteChange} vient de modifier cette fiche. Votre enregistrement sera refusé pour éviter d'écraser ses changements.</Body>
        </Card>
      ) : null}
      <Input label="Titre" value={title} onChangeText={setTitle} placeholder="Ex. Tarte au citron meringuée" />
      <EmojiPicker value={content.emoji ?? ''} name={title} onChange={(emoji) => patch({ emoji: emoji || undefined })} />
      {has('text') ? <Input label="Description" value={content.text ?? ''} onChangeText={(text) => patch({ text })} multiline /> : null}

      {has('fields') ? (
        <>
          <Label>Informations</Label>
          <ListEditor addLabel="Ajouter un champ"
            items={Object.entries(content.fields ?? {}).map(([k, v]) => ({ k, v }))}
            onChange={(rows) => patch({ fields: Object.fromEntries(rows.map((r) => [r.k, r.v])) })}
            empty={{ k: '', v: '' }} columns={[{ key: 'k', placeholder: 'Champ' }, { key: 'v', placeholder: 'Valeur', flex: 1.5 }]} />
        </>
      ) : null}
      {has('ingredients') ? (
        <>
          <Label>Quantités</Label>
          <ListEditor addLabel="Ajouter un ingrédient / élément" items={content.ingredients ?? []} onChange={(ingredients) => patch({ ingredients })}
            empty={{ name: '', qty: '', unit: '' }}
            columns={[{ key: 'name', placeholder: 'Nom', flex: 2 }, { key: 'qty', placeholder: 'Qté', numeric: true }, { key: 'unit', placeholder: 'Unité' }]} />
        </>
      ) : null}
      {has('allergens') ? (
        <>
          <Label>Allergènes</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ALLERGENS.map((a) => {
              const on = content.allergens?.includes(a) ?? false;
              return <Chip key={a} label={a} active={on} onPress={() => patch({ allergens: on ? content.allergens!.filter((x) => x !== a) : [...(content.allergens ?? []), a] })} />;
            })}
          </View>
        </>
      ) : null}
      {has('steps') ? (
        <>
          <Label>Étapes</Label>
          <ListEditor addLabel="Ajouter une étape" items={(content.steps ?? []).map((s) => ({ s }))} onChange={(r) => patch({ steps: r.map((x) => x.s) })}
            empty={{ s: '' }} columns={[{ key: 's', placeholder: 'Décrire l\'étape', multiline: true }]} />
        </>
      ) : null}
      {has('checklist') ? (
        <>
          <Label>Check-list</Label>
          <ListEditor addLabel="Ajouter un point" items={content.checklist ?? []} onChange={(checklist) => patch({ checklist })}
            empty={{ label: '' }} columns={[{ key: 'label', placeholder: 'Point à vérifier' }]} />
        </>
      ) : null}
      {has('photos') ? (
        <>
          <Label>Photos</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {content.photos?.map((p) => (
              <Pressable key={p} onLongPress={() => patch({ photos: content.photos!.filter((x) => x !== p) })}><RemoteImage path={p} size={100} /></Pressable>
            ))}
          </View>
          <Button variant="ghost" icon="image-outline" title="Ajouter une photo" onPress={addPhoto} />
        </>
      ) : null}
      {has('attachments') ? (
        <>
          <Label>Documents</Label>
          {content.attachments?.map((a) => (
            <View key={a.path} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}><FileLink path={a.path} name={a.name} /></View>
              <Pressable onPress={() => patch({ attachments: content.attachments!.filter((x) => x.path !== a.path) })}>
                <Ionicons name="remove-circle-outline" size={22} color={c.danger} />
              </Pressable>
            </View>
          ))}
          <Button variant="ghost" icon="document-attach-outline" title="Ajouter un document" onPress={addDoc} />
        </>
      ) : null}

      {params.id ? (
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, color: c.text, fontSize: 16 }}>Modification importante</Text>
            <Switch value={important} onValueChange={setImportant} />
          </View>
          <Body muted style={{ fontSize: 13 }}>Les membres seront notifiés.</Body>
          <Input placeholder="Résumé de la modification (facultatif)" value={note} onChangeText={setNote} />
        </Card>
      ) : null}
      <Button title="Enregistrer" onPress={save} loading={busy} disabled={!title.trim() || !category} />
    </Screen>
  );
}
