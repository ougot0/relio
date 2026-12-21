import { router, Stack } from 'expo-router';
import { TaskForm } from '../../components/TaskForm';
import { Screen } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../providers/AuthProvider';
import { useCompany } from '../../providers/CompanyProvider';

export default function NewTask() {
  const { company } = useCompany();
  const { session } = useAuth();
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Nouvelle tâche', presentation: 'modal' }} />
      <TaskForm submitLabel="Créer la tâche" onSubmit={async (d) => {
        const { error } = await supabase.from('tasks').insert({ ...d, company_id: company!.id, created_by: session!.user.id });
        if (error) throw error;
        router.back();
      }} />
    </Screen>
  );
}
