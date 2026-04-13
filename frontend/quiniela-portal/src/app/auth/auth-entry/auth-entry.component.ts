import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../auth.service';
import { UiFeedbackService } from '../../shared/services/ui-feedback.service';

@Component({
  selector: 'app-auth-entry',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
  ],
  templateUrl: './auth-entry.component.html',
  styleUrl: './auth-entry.component.scss',
})
export class AuthEntryComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);
  private router = inject(Router);
  private feedback = inject(UiFeedbackService);

  loading = signal(false);
  emailChecked = signal(false);
  emailExists = signal(false);

  showCheckedPassword = false;

  form = this.fb.group({
    email: [
        '',
        [
        Validators.required,
        Validators.email,
        Validators.pattern(/^[a-zA-Z0-9._%+-]+@imss\.gob\.mx$/),
        ],
    ],
    password: [''],
  });

  submit() {
    if (!this.emailChecked()) {
      this.checkEmail();
      return;
    }

    if (this.emailExists()) {
      this.login();
    }
  }

  checkEmail() {
    if (this.form.controls.email.invalid) {
      this.form.controls.email.markAsTouched();
      return;
    }

    this.loading.set(true);

    const email = this.form.controls.email.value?.trim() ?? '';

    this.authService.checkEmail({ email }).subscribe({
      next: (response) => {
        this.loading.set(false);
        this.emailChecked.set(true);

        if (response.exists) {
          this.emailExists.set(true);
          this.form.controls.password.setValidators([
            Validators.required,
            Validators.minLength(6),
          ]);
          this.form.controls.password.updateValueAndValidity();
        } else {
          this.emailExists.set(false);
          this.router.navigate(['/enroll'], {
            state: { email: response.email },
          });
        }
      },
      error: (error) => {
        this.loading.set(false);
        this.feedback.showError(
          error?.error?.message || 'No se pudo realizar la operación. Intenta nuevamente.',
        );
      },
    });
  }

  login() {
    if (this.form.controls.password.invalid) {
      this.form.controls.password.markAsTouched();
      return;
    }

    this.loading.set(true);

    this.authService
      .login({
        email: this.form.controls.email.value?.trim() ?? '',
        password: this.form.controls.password.value ?? '',
      })
      .subscribe({
        next: (response) => {
          this.loading.set(false);
          this.authService.saveToken(response.accessToken);

          const route = this.authService.resolveNextRoute(response.nextStep);
          this.router.navigate([route]);
        },
        error: (error) => {
          this.loading.set(false);
          this.snackBar.open(
            error?.error?.message || 'No se pudo iniciar sesión',
            'Cerrar',
            { duration: 4000 },
          );
        },
      });
  }

  resetEmailFlow() {
    this.emailChecked.set(false);
    this.emailExists.set(false);
    this.form.controls.password.reset('');
    this.form.controls.password.clearValidators();
    this.form.controls.password.updateValueAndValidity();
  }

  showEmailError() {
    const control = this.form.controls.email;
    return control.touched && control.invalid;
  }

    canSubmit() {
        if (!this.emailChecked()) {
            return this.form.controls.email.valid;
        }
        if (this.emailExists()) {
            return this.form.controls.email.valid && this.form.controls.password.valid;
        }
        return false;
    }

    showEmailHint() {
        const control = this.form.controls.email;
        return !control.valid;
    }

    toggleCheckedPassword(): void {
      this.showCheckedPassword = !this.showCheckedPassword;
    }

}