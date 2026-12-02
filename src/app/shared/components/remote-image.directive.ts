import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Directive, ElementRef, Input, OnDestroy, inject } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Subscription, timeout } from 'rxjs';

const AWS_UPLOAD_PREFIX = 'http://32.198.138.75:3002/uploads/';

@Directive({
  selector: 'img[appRemoteImage]',
  standalone: true,
})
export class RemoteImageDirective implements OnDestroy {
  private readonly element = inject(ElementRef<HTMLImageElement>);
  private readonly http = inject(HttpClient);
  private readonly isNative = Capacitor.isNativePlatform();
  private requestId = 0;
  private request?: Subscription;
  private objectUrl?: string;

  @Input()
  set appRemoteImage(url: string | null | undefined) {
    const requestId = ++this.requestId;
    this.request?.unsubscribe();
    this.releaseObjectUrl();

    const image = this.element.nativeElement;
    if (!url) {
      image.removeAttribute('src');
      return;
    }

    // Keep browser behavior as-is. On Android, fetch AWS HTTP images through
    // Capacitor's native XHR transport and render the resulting local Blob URL.
    if (!this.isNative || !url.startsWith(AWS_UPLOAD_PREFIX)) {
      image.src = url;
      return;
    }

    image.removeAttribute('src');
    this.request = this.http.get(url, { responseType: 'blob' }).pipe(
      timeout({ first: 20_000 }),
    ).subscribe({
      next: (blob) => {
        if (requestId !== this.requestId) return;
        if (!blob.size || !blob.type.startsWith('image/')) {
          console.error('[InspectaApp] La evidencia remota no respondió como imagen.', {
            contentType: blob.type || 'desconocido',
          });
          return;
        }
        this.objectUrl = URL.createObjectURL(blob);
        image.src = this.objectUrl;
      },
      error: (error: unknown) => {
        if (requestId !== this.requestId) return;
        console.error('[InspectaApp] No se pudo cargar una fotografía remota.', {
          status: error instanceof HttpErrorResponse ? error.status : undefined,
        });
      },
    });
  }

  ngOnDestroy(): void {
    this.requestId++;
    this.request?.unsubscribe();
    this.releaseObjectUrl();
  }

  private releaseObjectUrl(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = undefined;
  }
}
