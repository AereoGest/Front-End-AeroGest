import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MisMillas } from './mis-millas';

describe('MisMillas', () => {
  let component: MisMillas;
  let fixture: ComponentFixture<MisMillas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MisMillas],
    }).compileComponents();

    fixture = TestBed.createComponent(MisMillas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
