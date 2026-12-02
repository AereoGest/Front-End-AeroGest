import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { Ayuda } from './ayuda';
import { I18nService } from '../../services/i18n';
import { ThemeService } from '../../services/theme';

describe('Ayuda', () => {
  let fixture: ComponentFixture<Ayuda>;
  let i18n: I18nService;
  let theme: ThemeService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Ayuda],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    i18n = TestBed.inject(I18nService);
    theme = TestBed.inject(ThemeService);
    fixture = TestBed.createComponent(Ayuda);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('muestra preguntas frecuentes, canales de contacto y traduce entre ES y EN', () => {
    i18n.setLang('es');
    theme.set('dark');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('¿En qué podemos ayudarte?');
    expect(fixture.nativeElement.querySelectorAll('.help-faq-item').length).toBe(4);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    i18n.setLang('en');
    theme.set('light');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('How can we help you?');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});
