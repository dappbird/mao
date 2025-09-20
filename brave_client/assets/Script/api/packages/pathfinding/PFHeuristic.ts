/** 寻路系统-距离算法 */
export abstract class PFHeuristic {

    /**曼哈顿距离 */
    public static manhattan(dx: number, dy: number): number {
        return dx + dy;
    }

    /**欧几里德距离 */
    public static euclidean(dx: number, dy: number): number {
        return Math.floor(Math.sqrt(dx * dx + dy * dy));
    }

    /**Octile 距离(核心思想就是假定只能做 45 度角转弯) */
    public static octile(dx: number, dy: number): number {
        const F = Math.SQRT2 - 1;
        return (dx < dy) ? (F * dx + dy) : (F * dy + dx);
    }

    /**chebyshev距离 */
    public static chebyshev(dx: number, dy: number): number {
        return dx > dy ? dx : dy;
    }
}