import Decimal from "decimal.js";
import { getLogger } from "pinus";
import { MyDecimal } from "../decimal/MyDecimal";
import { Random } from "./Random";

/**数学处理工具 */
export abstract class MathUtils {



    /**
   * 求两个有序数组的交集和差集
   * @param k1 
   * @param k2 
   * @param v1 
   * @param v2 
   * @param cmp 
   * @param outInPool 结果数据使用缓存池
   * @returns 
   */
    public static intersectSortedArray<T>(
        k1: T[],
        k2: T[],
        v1?: any[],
        v2?: any[],
        cmp?: (v1: any, v2: any) => boolean,
        outInPool = false
    ): T[][] {

        if (!k1 || !k2) {
            return [];
        }

        const len1 = k1.length;
        const len2 = k2.length;
        const intersect: T[] = outInPool ? [] : [];
        const v1set: T[] = outInPool ? [] : [];
        const v2set: T[] = outInPool ? [] : [];

        let i = 0;
        let j = 0;

        if (v1 && v2) {
            if (cmp) {
                for (; i < len1 && j < len2;) {
                    if (k1[i] === k2[j]) {
                        if (!cmp(v1[i], v2[j])) {
                            intersect.push(k1[i]);
                        }
                        i++;
                        j++;
                    }
                    else if (k1[i] < k2[j]) {
                        v1set.push(k1[i]);
                        i++;
                    }
                    else {
                        v2set.push(k2[j]);
                        j++;
                    }
                }
            }
            else {
                for (; i < len1 && j < len2;) {
                    if (k1[i] === k2[j]) {
                        if (v1[i] !== v2[j]) {
                            intersect.push(k1[i]);
                        }
                        i++;
                        j++;
                    }
                    else if (k1[i] < k2[j]) {
                        v1set.push(k1[i]);
                        i++;
                    }
                    else {
                        v2set.push(k2[j]);
                        j++;
                    }
                }
            }
        }
        else {
            for (; i < len1 && j < len2;) {
                if (k1[i] === k2[j]) {
                    intersect.push(k1[i]);
                    i++;
                    j++;
                }
                else if (k1[i] < k2[j]) {
                    v1set.push(k1[i]);
                    i++;
                }
                else {
                    v2set.push(k2[j]);
                    j++;
                }
            }
        }

        for (; i < len1; i++) {
            v1set.push(k1[i]);
        }
        for (; j < len2; j++) {
            v2set.push(k2[j]);
        }

        //复合结果
        const result = outInPool ? [] : [];
        result[0] = intersect;
        result[1] = v1set;
        result[2] = v2set;

        return result;
    }


    /**
     * 获取正太分布
     * @param mean 基准值
     * @param std_dev 偏移范围
     * @param random 随机函数
     * @returns 
     */
    public static getNormalDistribution(mean = 0, std_dev = 1, random = Math.random): number {
        let u: number;
        let v: number;
        let w: number;
        do {
            u = random() * 2 - 1.0;
            v = random() * 2 - 1.0;
            w = u * u + v * v;
        } while (w === 0.0 || w >= 1.0)
        //Box-Muller转换
        const c = Math.sqrt((-2 * Math.log(w)) / w);
        //2个标准正态分布的随机数 [u*c, v*c];
        return mean + u * c * std_dev;
    }


    /**
     * 移除空元素(num元素默认移除NAN)
     * @param list 
     * @param left 
     * @param right 
     */
    public static removeEmptyItem(list: any[], left = 0, right = list ? (list.length - 1) : -1): void {
        if (!list || right < left) {
            return;
        }

        let idx = -1;

        if (typeof (list[left]) === 'number') {
            for (let i = right; i >= left; i--) {
                if (isNaN(list[i] as number)) {
                    if (idx >= 0) {
                        list.splice(i + 1, idx - i);
                        idx = -1;
                    }
                }
                else {
                    if (idx === -1) {
                        idx = i;
                    }
                }
            }
        }
        else {
            for (let i = right; i >= left; i--) {
                if (list[i]) {
                    if (idx >= 0) {
                        list.splice(i + 1, idx - i);
                        idx = -1;
                    }
                }
                else {
                    if (idx === -1) {
                        idx = i;
                    }
                }
            }
        }

        if (idx >= 0) {
            list.splice(left, idx - left);
        }
    }

    /**
     * 限制范围
     * @param v 
     * @param min 
     * @param max 
     */
    public static clamp(v: number, min = 0, max = 1): number {
        if (min > max) {
            const tmp = min;
            min = max;
            max = tmp;
        }
        if (v < min) {
            return min;
        }
        else if (v > max) {
            return max;
        }
        else {
            return v;
        }
    }


    /**
     * 限制范围
     * @param v 
     * @param min 
     * @param max 
     */
    public static clampDecial(
        v: Decimal,
        min = MyDecimal.ZERO,
        max = MyDecimal.ONE
    ): Decimal {
        if (min.greaterThan(max)) {
            const tmp = min;
            min = max;
            max = tmp;
        }
        if (v.lessThan(min)) {
            return min;
        }
        else if (v.greaterThan(max)) {
            return max;
        }
        else {
            return v;
        }
    }


    /**通用随机 */
    private static comRandom = new Random();

    /**随机值(前后包含) */
    public static random(min: number, max: number): number {
        return this.comRandom.random(min, max);
    }

    /**交换元素 */
    public static swapItem(list: any[], idx1: number, idx2: number): void {
        if (idx1 !== idx2) {
            const t = list[idx1];
            list[idx1] = list[idx2];
            list[idx2] = t;
        }
    }

    /**
    * 等概率获取N个数组元素
    * @param list 
    * @param size 要的元素个数
    */
    public static getRandomList(list: any[], size: number): any[] {
        if (!list || size <= 0) {
            return;
        }

        const rl = [];

        if (size >= list.length) {
            for (let i = list.length - 1; i >= 0; i--) {
                rl.push(list[i]);
            }
        }
        else {
            for (let i = 0; i < size; i++) {
                rl.push(list[i]);
            }

            const len = list.length;
            for (let i = size; i < len; i++) {
                if (Math.random() <= size / (i + 1)) {
                    const idx = this.random(0, size - 1);
                    rl[idx] = list[i];
                }
            }
        }

        if (rl.length > size) {
            getLogger('MathUtils').error('random error ->' + size + ', ' + rl.length);
            while (rl.length > size) {
                rl.pop();
            }
        }

        return rl;
    }


}