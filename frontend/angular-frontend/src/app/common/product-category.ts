export class ProductCategory {

    constructor(
    public id: number,
    public categoryName: string, public departmentId?: number, public parentId?: number) {
    }
}
