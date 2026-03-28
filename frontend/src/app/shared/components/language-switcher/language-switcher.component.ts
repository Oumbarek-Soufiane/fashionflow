import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-language-switcher',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="lang-container">
      <select (change)="switchLanguage($event)" class="brutalist-select">
        <option value="fr" [selected]="translate.currentLang === 'fr'">FR</option>
        <option value="en" [selected]="translate.currentLang === 'en'">EN</option>
        <option value="ar" [selected]="translate.currentLang === 'ar'">AR</option>
        <option value="es" [selected]="translate.currentLang === 'es'">ES</option>
      </select>
    </div>
  `,
  styles: [`
    .lang-container {
      display: inline-block;
      margin: 0 1rem;
    }
    .brutalist-select {
      font-family: 'Barlow Condensed', sans-serif;
      font-weight: 800;
      font-size: 1rem;
      text-transform: uppercase;
      background: #fff;
      color: #000;
      border: 2px solid #000;
      padding: 4px 8px;
      cursor: pointer;
      outline: none;
      transition: all 0.1s ease;
      /* Remove default arrow for a cleaner look */
      appearance: none; 
      text-align: center;
    }
    .brutalist-select:hover {
      background: #000;
      color: #fff;
      box-shadow: 4px 4px 0px #767677;
    }
  `]
})
export class LanguageSwitcherComponent {
  translate = inject(TranslateService);

  switchLanguage(event: Event) {
    const lang = (event.target as HTMLSelectElement).value;
    this.translate.use(lang);

    // 🛑 ARABIC LAYOUT ENGINE
    // This flips the entire site for Arabic speakers
    if (lang === 'ar') {
      document.documentElement.dir = 'rtl';
      document.documentElement.lang = 'ar';
    } else {
      document.documentElement.dir = 'ltr';
      document.documentElement.lang = lang;
    }
  }
}