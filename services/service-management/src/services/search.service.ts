import { Client } from '@elastic/elasticsearch';
import { logger } from '../utils/logger';

interface ServiceDocument {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  subcategoryId?: string;
  subcategoryName?: string;
  providerId: string;
  providerName: string;
  providerRating: number;
  pricing: {
    type: string;
    amount: number;
    currency: string;
  };
  location: {
    type: string;
    city?: string;
    state?: string;
    country: string;
    coordinates?: {
      lat: number;
      lon: number;
    };
  };
  tags: string[];
  averageRating: number;
  reviewCount: number;
  bookingCount: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export class SearchService {
  private client: Client;
  private indexName: string = 'services';

  constructor() {
    this.client = new Client({
      node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
      auth: process.env.ELASTICSEARCH_AUTH
        ? {
            username: process.env.ELASTICSEARCH_USERNAME || 'elastic',
            password: process.env.ELASTICSEARCH_PASSWORD || '',
          }
        : undefined,
    });

    this.initializeIndex();
  }

  private async initializeIndex(): Promise<void> {
    try {
      const exists = await this.client.indices.exists({
        index: this.indexName,
      });

      if (!exists) {
        await this.client.indices.create({
          index: this.indexName,
          body: {
            settings: {
              number_of_shards: 2,
              number_of_replicas: 1,
              analysis: {
                analyzer: {
                  service_analyzer: {
                    type: 'custom',
                    tokenizer: 'standard',
                    filter: ['lowercase', 'asciifolding', 'stop', 'snowball'],
                  },
                },
              },
            },
            mappings: {
              properties: {
                id: { type: 'keyword' },
                title: {
                  type: 'text',
                  analyzer: 'service_analyzer',
                  fields: {
                    keyword: { type: 'keyword' },
                  },
                },
                description: {
                  type: 'text',
                  analyzer: 'service_analyzer',
                },
                categoryId: { type: 'keyword' },
                categoryName: {
                  type: 'text',
                  fields: {
                    keyword: { type: 'keyword' },
                  },
                },
                subcategoryId: { type: 'keyword' },
                subcategoryName: {
                  type: 'text',
                  fields: {
                    keyword: { type: 'keyword' },
                  },
                },
                providerId: { type: 'keyword' },
                providerName: { type: 'text' },
                providerRating: { type: 'float' },
                pricing: {
                  properties: {
                    type: { type: 'keyword' },
                    amount: { type: 'float' },
                    currency: { type: 'keyword' },
                  },
                },
                location: {
                  properties: {
                    type: { type: 'keyword' },
                    city: { type: 'keyword' },
                    state: { type: 'keyword' },
                    country: { type: 'keyword' },
                    coordinates: { type: 'geo_point' },
                  },
                },
                tags: { type: 'keyword' },
                averageRating: { type: 'float' },
                reviewCount: { type: 'integer' },
                bookingCount: { type: 'integer' },
                status: { type: 'keyword' },
                createdAt: { type: 'date' },
                updatedAt: { type: 'date' },
              },
            },
          },
        });

        logger.info(`Elasticsearch index '${this.indexName}' created`);
      }
    } catch (error) {
      logger.error('Failed to initialize Elasticsearch index:', error);
    }
  }

  async indexService(service: any): Promise<void> {
    try {
      const document: ServiceDocument = {
        id: service.id,
        title: service.title,
        description: service.description,
        categoryId: service.categoryId,
        categoryName: service.category?.name || '',
        subcategoryId: service.subcategoryId,
        subcategoryName: service.subcategory?.name,
        providerId: service.providerId,
        providerName: `${service.provider?.firstName} ${service.provider?.lastName}`,
        providerRating: service.provider?.providerProfile?.averageRating || 0,
        pricing: service.pricing,
        location: {
          type: service.location.type,
          city: service.location.city,
          state: service.location.state,
          country: service.location.country,
          coordinates: service.location.coordinates
            ? {
                lat: service.location.coordinates.latitude,
                lon: service.location.coordinates.longitude,
              }
            : undefined,
        },
        tags: service.tags || [],
        averageRating: service.averageRating || 0,
        reviewCount: service._count?.reviews || 0,
        bookingCount: service._count?.bookings || 0,
        status: service.status,
        createdAt: service.createdAt,
        updatedAt: service.updatedAt,
      };

      await this.client.index({
        index: this.indexName,
        id: service.id,
        document,
      });

      logger.info(`Service ${service.id} indexed in Elasticsearch`);
    } catch (error) {
      logger.error(`Failed to index service ${service.id}:`, error);
    }
  }

  async removeService(serviceId: string): Promise<void> {
    try {
      await this.client.delete({
        index: this.indexName,
        id: serviceId,
      });

      logger.info(`Service ${serviceId} removed from Elasticsearch`);
    } catch (error) {
      logger.error(`Failed to remove service ${serviceId}:`, error);
    }
  }

  async search(query: any): Promise<any> {
    try {
      const {
        q,
        categoryId,
        subcategoryId,
        minPrice,
        maxPrice,
        locationType,
        city,
        state,
        country,
        latitude,
        longitude,
        radius,
        tags,
        minRating,
        sortBy = 'relevance',
        page = 1,
        limit = 20,
      } = query;

      const from = (page - 1) * limit;

      // Build query
      const must: any[] = [
        { term: { status: 'published' } },
      ];

      if (q) {
        must.push({
          multi_match: {
            query: q,
            fields: ['title^3', 'description^2', 'tags', 'categoryName', 'subcategoryName'],
            type: 'best_fields',
            fuzziness: 'AUTO',
          },
        });
      }

      if (categoryId) {
        must.push({ term: { categoryId } });
      }

      if (subcategoryId) {
        must.push({ term: { subcategoryId } });
      }

      if (locationType) {
        must.push({ term: { 'location.type': locationType } });
      }

      if (city) {
        must.push({ term: { 'location.city': city } });
      }

      if (state) {
        must.push({ term: { 'location.state': state } });
      }

      if (country) {
        must.push({ term: { 'location.country': country } });
      }

      if (tags && tags.length > 0) {
        must.push({ terms: { tags } });
      }

      const filter: any[] = [];

      if (minPrice || maxPrice) {
        filter.push({
          range: {
            'pricing.amount': {
              ...(minPrice && { gte: minPrice }),
              ...(maxPrice && { lte: maxPrice }),
            },
          },
        });
      }

      if (minRating) {
        filter.push({
          range: {
            averageRating: { gte: minRating },
          },
        });
      }

      if (latitude && longitude && radius) {
        filter.push({
          geo_distance: {
            distance: `${radius}km`,
            'location.coordinates': {
              lat: latitude,
              lon: longitude,
            },
          },
        });
      }

      // Build sort
      let sort: any[] = [];
      switch (sortBy) {
        case 'price_asc':
          sort = [{ 'pricing.amount': 'asc' }];
          break;
        case 'price_desc':
          sort = [{ 'pricing.amount': 'desc' }];
          break;
        case 'rating':
          sort = [{ averageRating: 'desc' }, { reviewCount: 'desc' }];
          break;
        case 'popular':
          sort = [{ bookingCount: 'desc' }, { reviewCount: 'desc' }];
          break;
        case 'newest':
          sort = [{ createdAt: 'desc' }];
          break;
        default:
          sort = [{ _score: 'desc' }, { averageRating: 'desc' }];
      }

      const response = await this.client.search({
        index: this.indexName,
        body: {
          query: {
            bool: {
              must,
              filter,
            },
          },
          sort,
          from,
          size: limit,
          track_total_hits: true,
        },
      });

      const hits = response.hits.hits;
      const total = typeof response.hits.total === 'number' 
        ? response.hits.total 
        : response.hits.total?.value || 0;

      return {
        services: hits.map((hit: any) => ({
          ...hit._source,
          score: hit._score,
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      logger.error('Elasticsearch search error:', error);
      throw error;
    }
  }

  async suggest(query: string, limit: number = 5): Promise<string[]> {
    try {
      const response = await this.client.search({
        index: this.indexName,
        body: {
          suggest: {
            service_suggest: {
              prefix: query,
              completion: {
                field: 'title.keyword',
                size: limit,
                skip_duplicates: true,
              },
            },
          },
        },
      });

      const suggestions = response.suggest?.service_suggest?.[0]?.options || [];
      return suggestions.map((option: any) => option.text);
    } catch (error) {
      logger.error('Elasticsearch suggest error:', error);
      return [];
    }
  }

  async aggregateByCategory(): Promise<any[]> {
    try {
      const response = await this.client.search({
        index: this.indexName,
        body: {
          size: 0,
          query: {
            term: { status: 'published' },
          },
          aggs: {
            categories: {
              terms: {
                field: 'categoryId',
                size: 50,
              },
              aggs: {
                category_name: {
                  terms: {
                    field: 'categoryName.keyword',
                    size: 1,
                  },
                },
                avg_price: {
                  avg: {
                    field: 'pricing.amount',
                  },
                },
                avg_rating: {
                  avg: {
                    field: 'averageRating',
                  },
                },
              },
            },
          },
        },
      });

      const buckets = response.aggregations?.categories?.buckets || [];
      return buckets.map((bucket: any) => ({
        categoryId: bucket.key,
        categoryName: bucket.category_name.buckets[0]?.key || '',
        count: bucket.doc_count,
        averagePrice: bucket.avg_price.value,
        averageRating: bucket.avg_rating.value,
      }));
    } catch (error) {
      logger.error('Elasticsearch aggregation error:', error);
      return [];
    }
  }

  async reindexAll(services: any[]): Promise<void> {
    try {
      const operations = services.flatMap((service) => [
        { index: { _index: this.indexName, _id: service.id } },
        {
          id: service.id,
          title: service.title,
          description: service.description,
          categoryId: service.categoryId,
          categoryName: service.category?.name || '',
          subcategoryId: service.subcategoryId,
          subcategoryName: service.subcategory?.name,
          providerId: service.providerId,
          providerName: `${service.provider?.firstName} ${service.provider?.lastName}`,
          providerRating: service.provider?.providerProfile?.averageRating || 0,
          pricing: service.pricing,
          location: service.location,
          tags: service.tags || [],
          averageRating: service.averageRating || 0,
          reviewCount: service._count?.reviews || 0,
          bookingCount: service._count?.bookings || 0,
          status: service.status,
          createdAt: service.createdAt,
          updatedAt: service.updatedAt,
        },
      ]);

      await this.client.bulk({ operations });

      logger.info(`Reindexed ${services.length} services`);
    } catch (error) {
      logger.error('Elasticsearch bulk reindex error:', error);
      throw error;
    }
  }
}
