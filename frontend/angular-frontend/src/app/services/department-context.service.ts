import { Injectable } from '@angular/core';
@Injectable({providedIn:'root'})
export class DepartmentContextService {
  departmentId: number | null = null;
  setDepartment(id: number | null | undefined): void { this.departmentId = id ?? null; }
  get informationOnly(): boolean { return this.departmentId === 1; }
}
