import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext.js';
import { userAPI } from '../services/api.js';
import { Card } from '../components/ui/card.js';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { toast } from 'sonner';

export default function UserProfilePage() {
  const navigate = useNavigate();
  const { user, refreshUser, changePassword, deleteAccount } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [profileSaving, setProfileSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleSaveProfile = async () => {
    if (!user?.id) return;
    try {
      setProfileSaving(true);
      await userAPI.updateProfile(user.id, {
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
      await refreshUser();
      toast.success('Perfil actualizado');
    } catch (error: any) {
      toast.error(error.message || 'No se pudo actualizar perfil');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      toast.error('Completa todos los campos de contraseña');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error('La confirmación no coincide con la nueva contraseña');
      return;
    }

    try {
      setPasswordSaving(true);
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      toast.success('Contraseña actualizada');
    } catch (error: any) {
      toast.error(error.message || 'No se pudo cambiar la contraseña');
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      toast.error('Ingresa tu contraseña actual para eliminar la cuenta');
      return;
    }
    if (deleteConfirm !== 'ELIMINAR') {
      toast.error('Escribe ELIMINAR para confirmar');
      return;
    }

    try {
      setDeleting(true);
      await deleteAccount(deletePassword);
      toast.success('Cuenta eliminada correctamente');
      navigate('/', { replace: true });
    } catch (error: any) {
      toast.error(error.message || 'No se pudo eliminar la cuenta');
    } finally {
      setDeleting(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Perfil de usuario</h1>
            <p className="text-sm text-gray-600">Gestiona tus datos, contraseña y cuenta.</p>
          </div>
          <Button variant="outline" onClick={() => navigate(-1)}>Volver</Button>
        </div>

        <Card className="p-5 space-y-4">
          <h2 className="font-semibold">Datos personales</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label>Email</Label>
              <Input value={user.email} disabled />
            </div>
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Teléfono</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Dirección</Label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => void handleSaveProfile()} disabled={profileSaving}>
              {profileSaving ? 'Guardando...' : 'Guardar cambios'}
            </Button>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="font-semibold">Cambiar contraseña</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Contraseña actual</Label>
              <Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Nueva contraseña</Label>
              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Confirmar nueva</Label>
              <Input type="password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => void handleChangePassword()} disabled={passwordSaving}>
              {passwordSaving ? 'Actualizando...' : 'Actualizar contraseña'}
            </Button>
          </div>
        </Card>

        <Card className="p-5 space-y-4 border-red-200 bg-red-50">
          <h2 className="font-semibold text-red-700">Zona de riesgo</h2>
          <p className="text-sm text-red-700">Esta acción elimina tu acceso y no se puede deshacer.</p>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Contraseña actual</Label>
              <Input type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Escribe ELIMINAR para confirmar</Label>
              <Input value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              variant="destructive"
              onClick={() => void handleDeleteAccount()}
              disabled={deleting}
            >
              {deleting ? 'Eliminando...' : 'Eliminar cuenta'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
