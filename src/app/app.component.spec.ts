import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
  });

  it('renders the registration fields as required', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    for (const name of ['childName', 'childClass', 'parentName', 'parentPhone']) {
      expect(element.querySelector<HTMLInputElement>(`input[name="${name}"]`)?.required).toBeTrue();
    }
    expect(element.querySelector('form')?.getAttribute('action')).toBeNull();
  });

  it('shows an in-page confirmation after the app confirms the save', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const form = element.querySelector('form')!;
    for (const [name, value] of Object.entries({
      childName: 'Alex Child',
      childClass: 'Class 3',
      parentName: 'Jordan Parent',
      parentPhone: '0123456789'
    })) {
      element.querySelector<HTMLInputElement>(`[name="${name}"]`)!.value = value;
    }
    spyOn(window, 'fetch').and.returnValue(Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ success: true })
    } as Response));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(window.fetch).toHaveBeenCalledWith('/api/registrations', jasmine.objectContaining({
      method: 'POST',
      body: jasmine.any(URLSearchParams)
    }));
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Your little star is registered!');
    expect(element.querySelector('.form-description')).toBeNull();
    expect(element.querySelector('form')).toBeNull();
  });

  it('keeps the form visible and shows an error when the save is not confirmed', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    spyOn(console, 'error');
    spyOn(window, 'fetch').and.returnValue(Promise.resolve({
      ok: false,
      json: () => Promise.resolve({ success: false })
    } as Response));
    element.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(element.querySelector('form')).not.toBeNull();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('We could not save your registration.');
  });

  it('accepts exactly ten digits for the phone number', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#parentPhone')!;
    input.value = '123456789';
    expect(input.checkValidity()).toBeFalse();
    input.value = '12345678901';
    expect(input.checkValidity()).toBeFalse();
    input.value = '123456789a';
    expect(input.checkValidity()).toBeFalse();
    input.value = '0123456789';
    expect(input.checkValidity()).toBeTrue();
  });

  it('removes non-digits and limits phone input to ten digits', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#parentPhone')!;
    input.value = 'a01-23456789xyz123';
    input.dispatchEvent(new Event('input'));
    expect(input.value).toBe('0123456789');
    expect(input.maxLength).toBe(10);
  });
});
