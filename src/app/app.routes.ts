import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { RegistrationForm } from './pages/registration-form/registration-form';
import { VerPerfil } from './pages/verPerfil/verPerfil';
import { LoginForm } from './pages/login-form/login-form';
import { Vuelos } from './pages/vuelos/vuelos';
import { Verify } from './pages/verify/verify';
import { Reservas } from './pages/historialReservas/reservas';
import { MiCarrito } from './pages/carrito/carrito';
import { authGuard } from './guards/auth.guard';
import { ForgotPassword } from './pages/forgot-password/forgot-password';
import { ResetPassword } from './pages/reset-password/reset-password';
import { Reserva } from './pages/reserva/reserva';
import { Asientos } from './pages/asientos/asientos';
import { Pago } from './pages/pago/pago';
import { checkoutPagoGuard } from './guards/checkoutPagoGuard';
import { adminGuard } from './guards/admin.guard';
import { empleadoGuard } from './guards/empleado.guard';
import { VuelosAdmin } from './pages/Admin/vuelos-admin/vuelos-admin';
import { AvionesAdmin } from './pages/Admin/aviones-admin/aviones-admin';
import { ReservasAdmin } from './pages/Admin/reservas-admin/reservas-admin';
import { PasajesAdmin } from './pages/Admin/pasajes-admin/pasajes-admin';
import { AdminPanel } from './pages/Admin/admin-panel/admin-panel';
import { Favoritos } from './pages/favoritos/favoritos';
import { CheckinMostrador} from './pages/check-in-mostrador/check-in-mostrador';
import { MisAsignaciones } from './pages/mis-asignaciones/mis-asignaciones';
import { AsignacionesAdmin } from './pages/Admin/asignaciones-admin/asignaciones-admin';
import { UsuariosAdmin } from './pages/Admin/usuarios-admin/usuarios-admin';
import { VentasAdmin } from './pages/Admin/ventas-admin/ventas-admin';
import { AeropuertosAdmin } from './pages/Admin/aeropuertos-admin/aeropuertos-admin';
import { DescuentosAdmin } from './pages/Admin/descuentos-admin/descuentos-admin';
import { Settings } from './pages/settings/settings';
import { MisMillas } from './pages/mis-millas/mis-millas';
import { Reviews } from './pages/reviews/reviews';
import { Ayuda } from './pages/ayuda/ayuda';
import { AlertasPrecio } from './pages/alertas-precio/alertas-precio';
import { Soporte } from './pages/soporte/soporte';
import { SoporteStaff } from './pages/soporte-staff/soporte-staff';
import { SoporteAdmin } from './pages/Admin/soporte-admin/soporte-admin';

export const routes: Routes = [
    { path: "", component: Home },
    { path: "register", component: RegistrationForm },
    { path: "perfil", component: VerPerfil, canActivate: [authGuard] },
    { path: "settings", component: Settings, canActivate: [authGuard] },
    { path: "configuracion", redirectTo: "settings" },
    { path: "login", component: LoginForm },
    { path: "vuelos", component: Vuelos },
    { path: "ayuda", component: Ayuda },
    { path: "soporte", component: Soporte },
    { path: "soporte-staff", component: SoporteStaff, canActivate: [empleadoGuard] },
    { path: "soporteAdmin", component: SoporteAdmin, canActivate: [adminGuard] },
    { path: "adminPanel", component: AdminPanel, canActivate: [adminGuard] },
    { path: "vuelosAdmin", component: VuelosAdmin, canActivate: [adminGuard] },
    { path: "avionesAdmin", component: AvionesAdmin, canActivate: [adminGuard] },
    { path: "reservasAdmin", component: ReservasAdmin, canActivate: [adminGuard] },
    { path: "pasajesAdmin", component: PasajesAdmin, canActivate: [adminGuard] },
    {path: "asignacionesAdmin", component: AsignacionesAdmin, canActivate: [adminGuard]},
    {path: "listaUsuariosAdmin", component: UsuariosAdmin, canActivate: [adminGuard]},
    {path: "ventasAdmin", component: VentasAdmin, canActivate: [adminGuard]},
    {path: "aeropuertosAdmin", component: AeropuertosAdmin, canActivate: [adminGuard]},
    {path: "descuentosAdmin", component: DescuentosAdmin, canActivate: [adminGuard]},
    { path: "verify", component: Verify },
    { path: "checkoutReserva", component: Reserva, canActivate: [authGuard] },
    {path: "checkoutReserva/pago", component: Pago, canActivate: [checkoutPagoGuard, authGuard] },
    { path: "reservas", component: Reservas, canActivate: [authGuard] },
    { path: "millas", component: MisMillas, canActivate: [authGuard] },
    { path: "mis-reservas", redirectTo: "reservas" },
    { path: "misReservas", redirectTo: "reservas" },
    { path: "carrito", component: MiCarrito, canActivate: [authGuard] },
    {path: "favoritos", component: Favoritos, canActivate: [authGuard]},
    { path: "alertas", component: AlertasPrecio, canActivate: [authGuard] },
    { path: "alertas-precio", redirectTo: "alertas" },
    {path: "forgot-password", component: ForgotPassword},
    {path: "reset-password", component: ResetPassword},
    {path: "asientos", component: Asientos, canActivate: [authGuard]},
    {path: "check-in", redirectTo: "reservas"},
    {path: "check-in-mostrador", component: CheckinMostrador, canActivate: [empleadoGuard]},
    {path: "mis-asignaciones", component: MisAsignaciones, canActivate: [empleadoGuard]},
    { path: 'reviews', component: Reviews },
    { path: "**", redirectTo: "" }
];
