import { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { logoUrl } from '../lib/supplierCatalog';
import { useColors } from '../theme';

/** Logo du fournisseur (icône de son site), sinon son initiale. */
export function SupplierLogo({ name, site, size = 40 }: { name: string; site?: string; size?: number }) {
  const c = useColors();
  const [failed, setFailed] = useState(false);
  const uri = site ? logoUrl(site) : null;
  const box = { width: size, height: size, borderRadius: size * 0.25, backgroundColor: '#fff', borderWidth: 1, borderColor: c.border,
    alignItems: 'center' as const, justifyContent: 'center' as const, overflow: 'hidden' as const };
  return (
    <View style={box}>
      {uri && !failed
        ? <Image source={{ uri }} style={{ width: size * 0.7, height: size * 0.7 }} resizeMode="contain" onError={() => setFailed(true)} />
        : <Text style={{ color: '#333', fontWeight: '700', fontSize: size * 0.42 }}>{name.trim().charAt(0).toUpperCase() || '?'}</Text>}
    </View>
  );
}
