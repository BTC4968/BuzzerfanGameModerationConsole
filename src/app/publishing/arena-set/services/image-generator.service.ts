import { Injectable } from '@angular/core';
import { toBlob } from 'html-to-image';

@Injectable({
  providedIn: 'root'
})
export class ImageGeneratorService {
  /**
   * Renders the given DOM element to a PNG Blob without downloading it.
   * Used by the publish flow to feed an in-memory image to PublishingService.
   */
  public async generateBlob(element: HTMLElement): Promise<Blob> {
    // Ensure the element is fully rendered
    await new Promise((resolve) => setTimeout(resolve, 200));

    const blob = await toBlob(element, {
      quality: 1.0,
      pixelRatio: 2,
      cacheBust: true,
      skipFonts: true,
      width: element.clientWidth,
      height: element.clientHeight,
    });

    if (!blob) {
      throw new Error('Failed to generate image blob');
    }
    return blob;
  }

  /**
   * Converts a DOM element to a PNG and triggers a browser download.
   * @param element The HTML element to capture.
   * @param filename The name of the file to save.
   */
  public async exportAsPng(element: HTMLElement, filename: string): Promise<void> {
    const blob = await this.generateBlob(element);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${filename}.png`;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 100);
  }
}
