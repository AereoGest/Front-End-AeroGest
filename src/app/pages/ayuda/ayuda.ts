import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { Auth } from '../../services/auth';
import { SoporteService } from '../../services/soporte-service';
import { SoporteFaq } from '../../Models/Soporte';
import type { TranslationKey } from '../../i18n/es';

interface PreguntaFrecuente {
  preguntaKey: TranslationKey;
  respuestaKey: TranslationKey;
}

@Component({
  selector: 'app-ayuda',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './ayuda.html',
  styleUrl: './ayuda.css',
})
export class Ayuda implements OnInit {
  protected readonly auth = inject(Auth);
  private readonly soporteService = inject(SoporteService);

  protected readonly faqsDb = signal<SoporteFaq[]>([]);

  protected readonly preguntas: readonly PreguntaFrecuente[] = [
    { preguntaKey: 'help.faq1Q', respuestaKey: 'help.faq1A' },
    { preguntaKey: 'help.faq2Q', respuestaKey: 'help.faq2A' },
    { preguntaKey: 'help.faq3Q', respuestaKey: 'help.faq3A' },
    { preguntaKey: 'help.faq4Q', respuestaKey: 'help.faq4A' },
  ];

  ngOnInit(): void {
    this.soporteService.obtenerFaqsActivas().subscribe({
      next: (lista) => this.faqsDb.set(lista ?? []),
      error: () => this.faqsDb.set([]),
    });
  }
}
