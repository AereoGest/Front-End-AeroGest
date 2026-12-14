import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { Footer } from './footer';
import { Auth } from '../../services/auth';
import { I18nService } from '../../services/i18n';
import { ThemeService } from '../../services/theme';

describe('Footer', () => {
  let component: Footer;
  let fixture: ComponentFixture<Footer>;
  let auth: Auth;
  let i18n: I18nService;
  let theme: ThemeService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Footer],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    auth = TestBed.inject(Auth);
    i18n = TestBed.inject(I18nService);
    theme = TestBed.inject(ThemeService);

    fixture = TestBed.createComponent(Footer);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  function obtenerHrefs(): string[] {
    const anchors = Array.from(fixture.nativeElement.querySelectorAll('a')) as HTMLAnchorElement[];
    return anchors.map((a) => a.getAttribute('href') ?? '');
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('para visitantes sin sesión enlaza únicamente interfaces públicas coherentes y sin mailto ni duplicados', () => {
    (auth as any).sesion.set(false);
    (auth as any).rolActual.set(null);
    fixture.detectChanges();

    const hrefs = obtenerHrefs();
    expect(hrefs.length).toBeGreaterThan(0);
    expect(hrefs.every((h) => h.startsWith('/'))).toBe(true);
    expect(hrefs.some((h) => h.startsWith('mailto:'))).toBe(false);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).toContain('/vuelos');
    expect(hrefs).toContain('/vuelos?orden=precio');
    expect(hrefs).toContain('/#destinos');
    expect(hrefs).toContain('/login');
    expect(hrefs).toContain('/register');
    expect(hrefs).toContain('/ayuda');
  });

  it('para usuarios autenticados muestra servicios de cuenta y sin duplicados', () => {
    (auth as any).sesion.set(true);
    (auth as any).rolActual.set('ROLE_USUARIO');
    fixture.detectChanges();

    const hrefs = obtenerHrefs();
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).toContain('/reservas');
    expect(hrefs).toContain('/millas');
    expect(hrefs).toContain('/carrito');
    expect(hrefs).toContain('/favoritos');
    expect(hrefs).toContain('/alertas');
    expect(hrefs).toContain('/perfil');
    expect(hrefs).toContain('/settings');
    expect(hrefs).toContain('/ayuda');
    expect(hrefs).not.toContain('/adminPanel');
  });

  it('para administradores y empleados incluye accesos acordes a su rol', () => {
    (auth as any).sesion.set(true);
    (auth as any).rolActual.set('ROLE_EMPLEADO');
    fixture.detectChanges();

    let hrefs = obtenerHrefs();
    expect(hrefs).toContain('/check-in-mostrador');
    expect(hrefs).toContain('/mis-asignaciones');
    expect(hrefs).not.toContain('/adminPanel');

    (auth as any).rolActual.set('ROLE_ADMIN');
    fixture.detectChanges();

    hrefs = obtenerHrefs();
    expect(hrefs).toContain('/check-in-mostrador');
    expect(hrefs).toContain('/adminPanel');
  });

  it('soporta traducción ES/EN y modo claro/oscuro', () => {
    i18n.setLang('es');
    theme.set('dark');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Centro de ayuda');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    i18n.setLang('en');
    theme.set('light');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Help center');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});
