import { TestBed } from '@angular/core/testing';
import { MillasService } from './millas-service';

describe('MillasService', () => {
  let service: MillasService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MillasService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
