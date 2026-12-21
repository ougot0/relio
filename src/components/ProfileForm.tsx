import { useState } from 'react';
import { uploadFile, useSignedUrl } from '../lib/files';
import type { Picked } from '../lib/pickers';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types';
import { ImageField } from './ImageField';
import { Input } from './ui';

export function useProfileForm(profile: Profile | null) {
  const [first, setFirst] = useState(profile?.first_name ?? '');
  const [last, setLast] = useState(profile?.last_name ?? '');
  const [photo, setPhoto] = useState<Picked | null>(null);
  const current = useSignedUrl('avatars', profile?.avatar_path);

  async function save(userId: string) {
    const patch: Partial<Profile> = { first_name: first.trim(), last_name: last.trim() };
    if (photo) patch.avatar_path = await uploadFile('avatars', userId, photo.uri, photo.name, photo.mime);
    const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
    if (error) throw error;
  }

  const fields = (
    <>
      <ImageField round label="Photo de profil" value={photo?.uri ?? current} onChange={setPhoto} />
      <Input label="Prénom" value={first} onChangeText={setFirst} textContentType="givenName" />
      <Input label="Nom" value={last} onChangeText={setLast} textContentType="familyName" />
    </>
  );
  return { fields, save, valid: first.trim().length > 0 && last.trim().length > 0 };
}
