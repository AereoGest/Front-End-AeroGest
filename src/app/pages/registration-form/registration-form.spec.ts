import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { RegistrationForm } from './registration-form';

describe('RegistrationForm', () => {
  let component: RegistrationForm;
  let fixture: ComponentFixture<RegistrationForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistrationForm],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(RegistrationForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debería alternar la visibilidad de la contraseña al hacer clic en el botón de ojito', () => {
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector<HTMLInputElement>('#reg-password');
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
