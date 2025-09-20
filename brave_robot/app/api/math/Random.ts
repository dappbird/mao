/**随机数算法 */
export class Random {
    /**公用 */
    public static publicRandom = new Random();

    /**随机数种子 */
    private randomSeed: number;

    public constructor(seed = 0) {
        this.randomSeed = seed;
    }

    /**随机(不包含最大值) */
    private randBySeed(seed: number) {
        this.randomSeed = (this.randomSeed * 9301 + 49297) % 233280;
        return Math.floor(this.randomSeed / (233280.0) * seed);
    }

    /**随机值(前后包含) */
    public random(min: number, max: number): number {
        if (min === max) {
            return min;
        }
        if (min > max) {
            const tmp = min;
            min = max;
            max = tmp;
        }
        const rv = this.randBySeed(max + 1 - min);
        return rv + min;
    }


    /**
     * 设置随机种子
     * @param seed 
     */
    public setSeed(seed: number): this {
        this.randomSeed = seed;
        return this;
    }
}