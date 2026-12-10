import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  isSubmitting = false;
  isSubmitted = false;
  submitError = '';

  async onSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement) || this.isSubmitting) return;

    this.isSubmitting = true;
    this.submitError = '';
    const formData = new FormData(form);
    const body = new URLSearchParams();
    for (const name of ['childName', 'childClass', 'parentName', 'parentPhone']) {
      const value = formData.get(name);
      if (typeof value === 'string') body.set(name, value);
    }

    try {
      const response = await window.fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body
      });
      const result: unknown = await response.json();
      if (!response.ok || !result || typeof result !== 'object' || !('success' in result) || result.success !== true) {
        throw new Error('Registration was not saved.');
      }
      this.isSubmitted = true;
    } catch (error) {
      console.error('Registration failed:', error);
      this.submitError = 'We could not save your registration. Please try again or contact the organizer.';
    } finally {
      this.isSubmitting = false;
    }
  }

  onPhoneInput(input: HTMLInputElement): void {
    const position = input.selectionStart;
    const value = input.value;
    input.value = value.replace(/[^0-9]/g, '').slice(0, 10);
    if (position !== null) {
      const newPosition = value.slice(0, position).replace(/[^0-9]/g, '').length;
      input.setSelectionRange(newPosition, newPosition);
    }
  }
}
