import { PrismaClient } from '@prisma/client';

export interface QueryOptions {
  skip?: number;
  take?: number;
  orderBy?: Record<string, 'asc' | 'desc'>;
  include?: Record<string, boolean | object>;
  where?: Record<string, any>;
}

export interface PaginationResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export abstract class BaseRepository<T> {
  protected prisma: PrismaClient;
  protected modelName: string;

  constructor(prisma: PrismaClient, modelName: string) {
    this.prisma = prisma;
    this.modelName = modelName;
  }

  protected getModel(): any {
    return (this.prisma as any)[this.modelName];
  }

  async findById(id: string, include?: Record<string, boolean | object>): Promise<T | null> {
    return this.getModel().findUnique({
      where: { id },
      include
    });
  }

  async findMany(options: QueryOptions = {}): Promise<T[]> {
    return this.getModel().findMany({
      skip: options.skip,
      take: options.take,
      where: options.where,
      orderBy: options.orderBy,
      include: options.include
    });
  }

  async findOne(where: Record<string, any>, include?: Record<string, boolean | object>): Promise<T | null> {
    return this.getModel().findFirst({
      where,
      include
    });
  }

  async create(data: Partial<T>): Promise<T> {
    return this.getModel().create({ data });
  }

  async update(id: string, data: Partial<T>): Promise<T> {
    return this.getModel().update({
      where: { id },
      data
    });
  }

  async delete(id: string): Promise<T> {
    return this.getModel().delete({
      where: { id }
    });
  }

  async count(where?: Record<string, any>): Promise<number> {
    return this.getModel().count({ where });
  }

  async exists(where: Record<string, any>): Promise<boolean> {
    const count = await this.getModel().count({ where });
    return count > 0;
  }

  async paginate(
    page: number = 1,
    pageSize: number = 10,
    options: Omit<QueryOptions, 'skip' | 'take'> = {}
  ): Promise<PaginationResult<T>> {
    const skip = (page - 1) * pageSize;
    const [data, total] = await Promise.all([
      this.findMany({ ...options, skip, take: pageSize }),
      this.count(options.where)
    ]);

    const totalPages = Math.ceil(total / pageSize);

    return {
      data,
      total,
      page,
      pageSize,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    };
  }

  async bulkCreate(data: Partial<T>[]): Promise<number> {
    const result = await this.getModel().createMany({ data });
    return result.count;
  }

  async bulkUpdate(where: Record<string, any>, data: Partial<T>): Promise<number> {
    const result = await this.getModel().updateMany({ where, data });
    return result.count;
  }

  async bulkDelete(where: Record<string, any>): Promise<number> {
    const result = await this.getModel().deleteMany({ where });
    return result.count;
  }

  async transaction<R>(fn: (tx: PrismaClient) => Promise<R>): Promise<R> {
    return this.prisma.$transaction(fn);
  }
}
