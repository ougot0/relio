import { Ionicons } from '@expo/vector-icons';
import { isHovered } from '../../lib/hover';
import { showActionSheet } from '../../lib/dialog';
import {
  AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState,
} from 'expo-audio';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FileLink, RemoteImage, VoicePlayer } from '../../components/Attachments';
import { ChannelRows, useChannels } from '../../components/ChannelList';
import { Avatar } from '../../components/ui';
import { useDesktop } from '../../components/WebShell';
import { useFileDrop } from '../../lib/fileDrop';
import { uploadFile } from '../../lib/files';
import { useWebRecorder } from '../../lib/webRecorder';
import { pickDocument, pickImage, type Picked } from '../../lib/pickers';
import { errorMessage, supabase } from '../../lib/supabase';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';
import { space, useColors } from '../../theme';
import type { Message } from '../../types';

const PAGE = 50;

function Conversation() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { company, member, memberName, can, membership } = useCompany();
  const moderator = membership?.role === 'dirigeant' || membership?.role === 'responsable';
  const { session } = useAuth();
  const uid = session!.user.id;
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [sending, setSending] = useState(false);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const rec = useAudioRecorderState(recorder);
  // Web : enregistrement via le navigateur (converti en WAV, lisible sur iPhone).
  const web = useWebRecorder();
  const [webSecs, setWebSecs] = useState(0);
  const isRecording = Platform.OS === 'web' ? web.isRecording : rec.isRecording;
  const recSecs = Platform.OS === 'web' ? webSecs : Math.round((rec.durationMillis ?? 0) / 1000);
  useEffect(() => {
    if (!web.isRecording) return setWebSecs(0);
    const t = setInterval(() => setWebSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [web.isRecording]);

  const load = useCallback(async () => {
    const { data } = await supabase.from('messages').select('*').eq('channel_id', id).order('created_at', { ascending: false }).limit(PAGE);
    setMessages((data ?? []) as Message[]);
  }, [id]);

  useEffect(() => {
    load();
    const ch = supabase.channel(`messages-${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `channel_id=eq.${id}` }, (p) => {
        const m = p.new as Message;
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [m, ...prev]));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages', filter: `channel_id=eq.${id}` }, (p) => {
        const m = p.new as Message;
        setMessages((prev) => prev.map((x) => (x.id === m.id ? m : x)));
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, (p) => {
        setMessages((prev) => prev.filter((x) => x.id !== (p.old as Message).id));
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id, load]);

  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);
  const pinned = messages.filter((m) => m.pinned);

  async function send(kind: Message['kind'] = 'text', file?: Picked) {
    if (kind === 'text' && !text.trim()) return;
    setSending(true);
    try {
      const attachment_path = file ? await uploadFile('company-files', `${company!.id}/messages`, file.uri, file.name, file.mime) : null;
      const { data, error } = await supabase.from('messages').insert({
        company_id: company!.id, channel_id: id, author_id: uid, kind,
        body: kind === 'text' ? text.trim() : '', attachment_path, attachment_name: file?.name ?? null, reply_to: replyTo?.id ?? null,
      }).select().single();
      if (error) throw error;
      setMessages((prev) => (prev.some((x) => x.id === data.id) ? prev : [data as Message, ...prev]));
      if (kind === 'text') setText('');
      setReplyTo(null);
    } catch (e) {
      Alert.alert("Échec de l'envoi", errorMessage(e));
    } finally {
      setSending(false);
    }
  }

  const dropping = useFileDrop((f) => send(f.mime?.startsWith('image/') ? 'image' : 'file', f));

  function attach() {
    if (Platform.OS === 'web') {
      return showActionSheet({ options: ['Photo', 'Document', 'Annuler'], cancelButtonIndex: 2 }, async (i) => {
        const f = i === 0 ? await pickImage() : i === 1 ? await pickDocument() : null;
        if (f) send(i === 1 ? 'file' : 'image', f);
      });
    }
    showActionSheet(
      { options: ['Prendre une photo', 'Photothèque', 'Document', 'Annuler'], cancelButtonIndex: 3 },
      async (i) => {
        const f = i === 0 ? await pickImage(true) : i === 1 ? await pickImage() : i === 2 ? await pickDocument() : null;
        if (f) send(i === 2 ? 'file' : 'image', f);
      },
    );
  }

  async function toggleRecord() {
    if (Platform.OS === 'web') {
      if (web.isRecording) {
        const f = await web.stop();
        if (f) send('voice', f);
      } else if (!(await web.start())) {
        Alert.alert('Micro', "Autorisez l'accès au micro dans votre navigateur (icône à gauche de l'adresse).");
      }
      return;
    }
    if (rec.isRecording) {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (recorder.uri) send('voice', { uri: recorder.uri, name: 'vocal.m4a', mime: 'audio/mp4' });
      return;
    }
    const perm = await AudioModule.requestRecordingPermissionsAsync();
    if (!perm.granted) return Alert.alert('Micro', "Autorisez l'accès au micro dans Réglages.");
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
  }

  function actions(m: Message) {
    const opts = ['Répondre'];
    if (can('messages_pin')) opts.push(m.pinned ? 'Désépingler' : 'Épingler');
    const other = m.author_id !== uid;
    if (other) opts.push('Signaler', `Bloquer ${memberName(m.author_id)}`);
    if (!other || moderator) opts.push('Supprimer');
    opts.push('Annuler');
    showActionSheet(
      { options: opts, cancelButtonIndex: opts.length - 1, destructiveButtonIndex: opts.indexOf('Supprimer') },
      async (i) => {
        const o = opts[i];
        if (o === 'Répondre') setReplyTo(m);
        if (o === 'Épingler' || o === 'Désépingler') {
          const { error } = await supabase.from('messages').update({ pinned: !m.pinned }).eq('id', m.id);
          if (error) Alert.alert('Erreur', errorMessage(error));
        }
        if (o === 'Supprimer') await supabase.from('messages').delete().eq('id', m.id).then(() => load());
        if (o === 'Signaler') report(m);
        if (o?.startsWith('Bloquer ')) block(m.author_id);
      },
    );
  }

  function report(m: Message) {
    const reasons = ['Contenu offensant', 'Harcèlement', 'Spam', 'Autre', 'Annuler'];
    showActionSheet({ title: 'Pourquoi signaler ce message ?', options: reasons, cancelButtonIndex: reasons.length - 1 }, async (i) => {
      if (i === reasons.length - 1) return;
      const { error } = await supabase.from('content_reports').insert({ company_id: m.company_id, message_id: m.id, reason: reasons[i] });
      if (error) return Alert.alert('Erreur', errorMessage(error));
      Alert.alert('Merci', 'Le message a été signalé au dirigeant et aux responsables, qui vont l\'examiner.');
    });
  }

  function block(user: string) {
    Alert.alert(`Bloquer ${memberName(user)} ?`, 'Vous ne verrez plus ses messages. Vous pourrez le débloquer dans Profil › Membres bloqués.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Bloquer', style: 'destructive', onPress: async () => {
        const { error } = await supabase.from('user_blocks').insert({ company_id: company!.id, blocked_id: user });
        if (error && !/duplicate/i.test(error.message)) return Alert.alert('Erreur', errorMessage(error));
        await load();
      } },
    ]);
  }

  async function loadMore() {
    const last = messages[messages.length - 1];
    if (!last || messages.length < PAGE) return;
    const { data } = await supabase.from('messages').select('*').eq('channel_id', id).lt('created_at', last.created_at)
      .order('created_at', { ascending: false }).limit(PAGE);
    if (data?.length) setMessages((prev) => [...prev, ...(data as Message[]).filter((d) => !prev.some((p) => p.id === d.id))]);
  }

  const renderItem = ({ item: m }: { item: Message }) => {
    const author = member(m.author_id)?.profile;
    const parent = m.reply_to ? byId.get(m.reply_to) : null;
    return (
      <Pressable onLongPress={() => actions(m)} delayLongPress={300}
        style={{ flexDirection: 'row', gap: 10, paddingHorizontal: space.lg, paddingVertical: 6 }}>
        <Avatar path={author?.avatar_path} name={memberName(m.author_id)} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Text style={{ fontWeight: '600', color: c.text, fontSize: 15 }}>{memberName(m.author_id)}</Text>
            <Text style={{ color: c.muted, fontSize: 12 }}>
              {new Date(m.created_at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
            </Text>
            {m.pinned ? <Ionicons name="pin" size={13} color={c.warning} /> : null}
          </View>
          {parent ? (
            <View style={{ borderLeftWidth: 3, borderLeftColor: c.accent, paddingLeft: 8 }}>
              <Text style={{ color: c.muted, fontSize: 13 }} numberOfLines={2}>
                {memberName(parent.author_id)} : {parent.body || (parent.kind === 'voice' ? 'Message vocal' : parent.attachment_name ?? 'Pièce jointe')}
              </Text>
            </View>
          ) : null}
          {m.body ? <Text style={{ color: c.text, fontSize: 16, lineHeight: 22 }}>{m.body}</Text> : null}
          {m.kind === 'image' && m.attachment_path ? <RemoteImage path={m.attachment_path} /> : null}
          {m.kind === 'voice' && m.attachment_path ? <VoicePlayer path={m.attachment_path} /> : null}
          {m.kind === 'file' && m.attachment_path ? <FileLink path={m.attachment_path} name={m.attachment_name ?? 'Document'} /> : null}
        </View>
        {Platform.OS === 'web' ? (
          <Pressable onPress={() => actions(m)} accessibilityLabel="Actions sur le message" hitSlop={8}
            style={(st) => ({ padding: 4, borderRadius: 8, alignSelf: 'flex-start', opacity: isHovered(st) ? 1 : 0.45 })}>
            <Ionicons name="ellipsis-horizontal" size={18} color={c.muted} />
          </Pressable>
        ) : null}
      </Pressable>
    );
  };

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={90} style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: `# ${name ?? 'Canal'}` }} />
      {pinned.length ? (
        <Pressable onPress={() => Alert.alert('Messages épinglés', pinned.map((p) => `• ${memberName(p.author_id)} : ${p.body || p.attachment_name || 'Pièce jointe'}`).join('\n\n'))}
          style={{ flexDirection: 'row', gap: 8, alignItems: 'center', padding: space.md, backgroundColor: c.card, borderBottomWidth: 1, borderBottomColor: c.border }}>
          <Ionicons name="pin" size={16} color={c.warning} />
          <Text style={{ color: c.text, flex: 1 }} numberOfLines={1}>{pinned[0].body || pinned[0].attachment_name || 'Message épinglé'}</Text>
          {pinned.length > 1 ? <Text style={{ color: c.muted }}>+{pinned.length - 1}</Text> : null}
        </Pressable>
      ) : null}
      <FlatList inverted data={messages} keyExtractor={(m) => m.id} renderItem={renderItem}
        onEndReached={loadMore} onEndReachedThreshold={0.3} contentContainerStyle={{ paddingVertical: space.sm }} />
      {dropping ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 8, left: 8, right: 8, bottom: 8, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: c.gold, backgroundColor: c.bg + 'E6', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="cloud-upload-outline" size={36} color={c.gold} />
          <Text style={{ color: c.text, fontSize: 16, marginTop: 8 }}>Déposez pour envoyer dans # {name ?? 'Canal'}</Text>
        </View>
      ) : null}
      {replyTo ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: space.lg, paddingVertical: 8, backgroundColor: c.soft }}>
          <Ionicons name="return-down-forward" size={16} color={c.accent} />
          <Text style={{ flex: 1, color: c.text }} numberOfLines={1}>Réponse à {memberName(replyTo.author_id)} : {replyTo.body || 'pièce jointe'}</Text>
          <Pressable onPress={() => setReplyTo(null)} hitSlop={10}><Ionicons name="close" size={18} color={c.muted} /></Pressable>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: space.sm, paddingBottom: Math.max(insets.bottom, space.sm),
        borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card }}>
        <Pressable onPress={attach} accessibilityLabel="Joindre" style={{ padding: 8 }}><Ionicons name="add-circle-outline" size={28} color={c.accent} /></Pressable>
        {isRecording ? (
          <View style={{ flex: 1, height: 40, justifyContent: 'center' }}>
            <Text style={{ color: c.danger, fontWeight: '600' }}>● Enregistrement… {recSecs} s</Text>
          </View>
        ) : (
          <TextInput value={text} onChangeText={setText} placeholder="Message" placeholderTextColor={c.muted} multiline
            accessibilityLabel="Message"
            onKeyPress={(e) => {
              // Web : Entrée envoie, Maj+Entrée va à la ligne.
              const k = e.nativeEvent as unknown as { key: string; shiftKey?: boolean; isComposing?: boolean };
              if (Platform.OS === 'web' && k.key === 'Enter' && !k.shiftKey && !k.isComposing) { e.preventDefault(); send(); }
            }}
            style={{ flex: 1, maxHeight: 120, minHeight: 40, borderRadius: 20, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10, fontSize: 16, color: c.text, backgroundColor: c.bg }} />
        )}
        {text.trim() ? (
          <Pressable onPress={() => send()} disabled={sending} accessibilityLabel="Envoyer" style={{ padding: 8 }}>
            <Ionicons name="arrow-up-circle" size={32} color={c.accent} />
          </Pressable>
        ) : (
          <Pressable onPress={toggleRecord} disabled={sending} accessibilityLabel={isRecording ? 'Envoyer le vocal' : 'Enregistrer un vocal'} style={{ padding: 8 }}>
            <Ionicons name={isRecording ? 'stop-circle' : 'mic-outline'} size={30} color={isRecording ? c.danger : c.accent} />
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

/** Ordinateur : liste des canaux à gauche, conversation à droite. Ailleurs : la conversation seule. */
export default function ChannelScreen() {
  const desktop = useDesktop();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { channels } = useChannels();
  const c = useColors();
  if (!desktop) return <Conversation />;
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: c.bg }}>
      <ScrollView style={{ width: 340, flexGrow: 0, borderRightWidth: 1, borderRightColor: c.border }} contentContainerStyle={{ padding: 16, gap: 10 }}>
        <ChannelRows channels={channels} activeId={id} replace />
      </ScrollView>
      <View style={{ flex: 1, minWidth: 0 }}><Conversation key={id} /></View>
    </View>
  );
}
