/**
 * 雪花ID生成器
 * 用于生成全局唯一的分布式ID
 */
export class SnowflakeIdGenerator {
  private sequence = 0n;
  private lastTimestamp = -1n;

  private readonly workerId: bigint;
  private readonly datacenterId: bigint;

  private readonly workerIdBits = 5n;
  private readonly datacenterIdBits = 5n;
  private readonly sequenceBits = 12n;

  private readonly maxWorkerId = -1n ^ (-1n << this.workerIdBits);
  private readonly maxDatacenterId = -1n ^ (-1n << this.datacenterIdBits);
  private readonly maxSequence = -1n ^ (-1n << this.sequenceBits);

  private readonly workerIdShift = this.sequenceBits;
  private readonly datacenterIdShift =
    this.sequenceBits + this.workerIdBits;
  private readonly timestampLeftShift =
    this.sequenceBits + this.workerIdBits + this.datacenterIdBits;

  private readonly epoch = 1609459200000n; // 2021-01-01 00:00:00

  constructor(workerId: bigint = 1n, datacenterId: bigint = 1n) {
    if (workerId > this.maxWorkerId || workerId < 0n) {
      throw new Error(
        `Worker ID must be between 0 and ${this.maxWorkerId}`,
      );
    }
    if (datacenterId > this.maxDatacenterId || datacenterId < 0n) {
      throw new Error(
        `Datacenter ID must be between 0 and ${this.maxDatacenterId}`,
      );
    }

    this.workerId = workerId;
    this.datacenterId = datacenterId;
  }

  nextId(): string {
    let timestamp = BigInt(Date.now());

    if (timestamp < this.lastTimestamp) {
      throw new Error('Clock moved backwards');
    }

    if (timestamp === this.lastTimestamp) {
      this.sequence = (this.sequence + 1n) & this.maxSequence;
      if (this.sequence === 0n) {
        timestamp = this.waitNextMillis(this.lastTimestamp);
      }
    } else {
      this.sequence = 0n;
    }

    this.lastTimestamp = timestamp;

    const id =
      ((timestamp - this.epoch) << this.timestampLeftShift) |
      (this.datacenterId << this.datacenterIdShift) |
      (this.workerId << this.workerIdShift) |
      this.sequence;

    return id.toString();
  }

  private waitNextMillis(lastTimestamp: bigint): bigint {
    let timestamp = BigInt(Date.now());
    while (timestamp <= lastTimestamp) {
      timestamp = BigInt(Date.now());
    }
    return timestamp;
  }
}

// 导出单例实例
export const snowflakeId = new SnowflakeIdGenerator();
