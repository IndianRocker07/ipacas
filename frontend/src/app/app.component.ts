import { Component, DestroyRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  section: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  sidebarOpen = false;
  activeSectionTitle = 'Operations Dashboard';
  readonly todayLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(new Date());

  readonly navItems: NavItem[] = [
    {
      label: 'Operations Dashboard',
      route: '/dashboard',
      icon: 'bi-speedometer2',
      section: 'Operations Dashboard'
    },
    {
      label: 'Customers',
      route: '/customers',
      icon: 'bi-people',
      section: 'Customer Registry'
    },
    {
      label: 'Insurance Products',
      route: '/products',
      icon: 'bi-box-seam',
      section: 'Product Catalog'
    },
    {
      label: 'Policies',
      route: '/policies',
      icon: 'bi-file-earmark-text',
      section: 'Policy Administration'
    },
    {
      label: 'Claims',
      route: '/claims',
      icon: 'bi-shield-exclamation',
      section: 'Claims Processing'
    },
    {
      label: 'Claim Documents',
      route: '/documents',
      icon: 'bi-folder-check',
      section: 'Document Verification'
    }
  ];

  constructor() {
    this.updateSectionTitle(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        this.sidebarOpen = false;
        this.updateSectionTitle(event.urlAfterRedirects);
      });
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
  }

  private updateSectionTitle(url: string): void {
    const matched = this.navItems.find((item) => url.startsWith(item.route));
    this.activeSectionTitle = matched ? matched.section : 'Operations Dashboard';
  }
}
