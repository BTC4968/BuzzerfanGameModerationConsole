import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChartCatalogue } from './chart-catalogue';

if (typeof ResizeObserver === 'undefined') {
globalThis.ResizeObserver = class ResizeObserverMock {
observe(): void {
  return;
}

unobserve(): void {
  return;
}

disconnect(): void {
  return;
}
};
}

describe('ChartCatalogue', () => {
  let component: ChartCatalogue;
  let fixture: ComponentFixture<ChartCatalogue>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChartCatalogue],
    }).compileComponents();

    fixture = TestBed.createComponent(ChartCatalogue);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
