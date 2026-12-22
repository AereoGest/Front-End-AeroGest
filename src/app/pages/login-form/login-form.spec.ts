import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { LoginForm } from './login-form';
import { Auth } from '../../services/auth';

describe('LoginForm', () => {
  let component: LoginForm;
  let fixture: ComponentFixture<LoginForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        Auth,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debería inicializar con formulario de login por defecto', () => {
    expect(component.paso2FA()).toBe(false);
    expect(component.cargando()).toBe(false);
    expect(component.mensajeError()).toBe('');
  });

  it('debería alternar la visibilidad de la contraseña al hacer clic en el botón de ojito', () => {
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector<HTMLInputElement>('#login-password');
    const toggleBtn = el.querySelector<HTMLButtonElement>('.password-toggle-btn');

    expect(input).toBeTruthy();
    expect(toggleBtn).toBeTruthy();
    expect(input?.type).toBe('password');
    expect(toggleBtn?.getAttribute('aria-pressed')).toBe('false');

    toggleBtn?.click();
    fixture.detectChanges();
    expect(input?.type).toBe('text');
    expect(toggleBtn?.getAttribute('aria-pressed')).toBe('true');

    toggleBtn?.click();
    fixture.detectChanges();
    expect(input?.type).toBe('password');
    expect(toggleBtn?.getAttribute('aria-pressed')).toBe('false');
  });
});
