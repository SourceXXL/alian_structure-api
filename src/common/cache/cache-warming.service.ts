import { Injectable, OnModuleInit } from "@nestjs/common";
import { logger } from "../../config/logger";
import type { CacheService } from "./cache.service";

/**
 * A warmer function that pre-loads data into the cache.
 *
 * @returns The number of entries warmed.
 */
export type CacheWarmerFn = (cache: CacheService) => Promise<number>;

/**
 * Describes a single warming task.
 */
export interface CacheWarmer {
  /** Human-readable name (used in logs). */
  name: string;

  /** The function that warms the cache. */
  execute: CacheWarmerFn;
}

/**
 * Maximum number of cache warmers executed concurrently.
 * Bounds parallelism so startup and periodic re-warming do not overload
 * backing stores when many warmers are registered.
 */
export const DEFAULT_WARMING_CONCURRENCY = 5;

/**
 * Pre-loads frequently accessed data into the cache on application startup.
 *
 * Register warmers via {@link registerWarmer} or by providing them through
 * the module configuration. All registered warmers run concurrently (up to
 * {@link DEFAULT_WARMING_CONCURRENCY} in flight at a time) during
 * {@link onModuleInit} with full error isolation — a failing warmer does not
 * block or abort other warmers.
 */
@Injectable()
export class CacheWarmingService implements OnModuleInit {
  private readonly warmers: CacheWarmer[] = [];

  constructor(private readonly cache: CacheService) {}

  /**
   * Register a warmer for execution at startup.
   */
  registerWarmer(warmer: CacheWarmer): void {
    this.warmers.push(warmer);
  }

  /**
   * Execute all registered warmers concurrently with bounded parallelism.
   * Called automatically during NestJS module initialisation.
   */
  async onModuleInit(): Promise<void> {
    if (this.warmers.length === 0) {
      logger.info("Cache warming: no warmers registered, skipping");
      return;
    }

    const startTime = Date.now();
    const warmers = [...this.warmers];

    logger.info({ warmerCount: warmers.length }, "Cache warming started");

    const { totalEntries, successCount, failCount } = await this.runWarmers(
      warmers,
      "Cache warmer failed",
      true,
    );

    const durationMs = Date.now() - startTime;
    logger.info(
      {
        warmers: warmers.length,
        success: successCount,
        failed: failCount,
        totalEntries,
        durationMs,
      },
      "Cache warming completed",
    );
  }

  /**
   * Manually trigger all warmers concurrently (e.g. via a scheduled job).
   */
  async warm(): Promise<{ totalEntries: number; durationMs: number }> {
    const start = Date.now();
    const { totalEntries } = await this.runWarmers(
      [...this.warmers],
      "Cache warmer failed during manual warm",
      false,
    );

    return { totalEntries, durationMs: Date.now() - start };
  }

  private async runWarmers(
    warmers: CacheWarmer[],
    errorLogMessage: string,
    logSuccessDebug: boolean,
  ): Promise<{
    totalEntries: number;
    successCount: number;
    failCount: number;
  }> {
    let totalEntries = 0;
    let successCount = 0;
    let failCount = 0;

    if (warmers.length === 0) {
      return { totalEntries, successCount, failCount };
    }

    const concurrency = Math.min(DEFAULT_WARMING_CONCURRENCY, warmers.length);
    let nextIndex = 0;

    const worker = async (): Promise<void> => {
      while (nextIndex < warmers.length) {
        const warmer = warmers[nextIndex++];
        try {
          const count = await warmer.execute(this.cache);
          totalEntries += count;
          successCount++;
          if (logSuccessDebug) {
            logger.debug(
              { warmer: warmer.name, entries: count },
              "Cache warmer completed",
            );
          }
        } catch (err) {
          failCount++;
          const errorMessage = err instanceof Error ? err.message : String(err);
          logger.error(
            { warmer: warmer.name, error: errorMessage },
            errorLogMessage,
          );
        }
      }
    };

    const workers = Array.from({ length: concurrency }, () => worker());
    await Promise.allSettled(workers);

    return { totalEntries, successCount, failCount };
  }

  /** List registered warmer names. */
  listWarmers(): string[] {
    return this.warmers.map((w) => w.name);
  }
}
