import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../auth.service';
import { MatIconModule } from '@angular/material/icon';
import { UiFeedbackService } from '../../shared/services/ui-feedback.service';

@Component({
  selector: 'app-enroll',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: './enroll.component.html',
  styleUrl: './enroll.component.scss',
})
export class EnrollComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private feedback = inject(UiFeedbackService);

  private state = history.state as { email?: string };

  showLoginPassword = false;

  form = this.fb.group({
    email: [this.state?.email ?? '', [Validators.required, Validators.email]],
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  loading = false;

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;

    this.authService
      .register({
        email: this.form.controls.email.value ?? '',
        fullName: this.form.controls.fullName.value ?? '',
        password: this.form.controls.password.value ?? '',
      })
      .subscribe({
        next: (response) => {
          this.loading = false;
          this.authService.saveToken(response.accessToken);

          const route = this.authService.resolveNextRoute(response.nextStep);
          this.router.navigate([route]);
        },
        error: (error) => {
          this.loading = false;
          this.feedback.showError(
            error?.error?.message || 'No se pudo completar el registro',
          );
        },
      });
  }

  toggleLoginPassword(): void {
    this.showLoginPassword = !this.showLoginPassword;
  }
}