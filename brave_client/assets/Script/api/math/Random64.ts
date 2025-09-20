import { Long } from '../struct/Long'

/**随机数算法 64 位*/
export class Random64 {

    /**空闲列表 */
    private static idleMtList: Long[][];

    //64位常规参数定义
    private static W: number;
    private static N: number;
    private static M: number;
    private static R: number;
    private static A: Long;
    private static F: Long;
    private static U: number;
    private static D: Long;
    private static S: number;
    private static B: Long;
    private static T: number;
    private static C: Long;
    private static L: number;
    private static MASK_LOWER: Long;
    private static MASK_UPPER: Long;

    /**右移位数 */
    private static shiftRightLong: Long;

    //计算过程过程中用到的临时参数
    private static tempLong1: Long;
    private static tempLong2: Long;
    private static tempLong3: Long;
    private static tempLong4: Long;
    private static tempLong5: Long;

    /**静态变量初始化 */
    private static initStatic(): void {
        this.W = 64;
        this.N = 312;
        this.M = 156;
        this.R = 31;
        this.A = Long.fromString('0xB5026F5AA96619E9', true, 16);
        this.F = Long.fromString('6364136223846793005', true, 10);
        this.U = 29;
        this.D = Long.fromString('0x5555555555555555', true, 16);
        this.S = 17;
        this.B = Long.fromString('0x71D67FFFEDA60000', true, 16);
        this.T = 37;
        this.C = Long.fromString('0xFFF7EEE000000000', true, 16);
        this.L = 43;
        this.MASK_UPPER = Long.ONE.shiftLeft(this.R);
        this.MASK_LOWER = this.MASK_UPPER.sub(Long.ONE);
        this.shiftRightLong = Long.fromAny(this.W - 2);

        //空闲列表
        this.idleMtList = [];

        //初始化临时参数
        this.tempLong1 = Long.fromBits(0, 0, false);
        this.tempLong2 = Long.fromBits(0, 0, false);
        this.tempLong3 = Long.fromBits(0, 0, false);
        this.tempLong4 = Long.fromBits(0, 0, false);
        this.tempLong5 = Long.fromBits(0, 0, false);
    }

    /**
     * 清空所有缓存的long数据
     */
    public static clearMTList(): void {
        const list = this.idleMtList;
        if (!list) {
            return;
        }
        for (let i = list.length - 1; i >= 0; i--) {
            const ls = list[i];
            for (let j = ls.length - 1; j >= 0; j--) {
                ls[j].destroy();
            }
            ls.length = 0;
            list[i] = undefined;
        }
        list.length = 0;
    }

    ////////////////////////////


    /**当前索引 */
    private index = 0;
    /**随机表 */
    private mt: Long[];


    /**初始化 */
    public constructor(seed: any) {
        //初始化静态
        if (Random64.R === undefined) {
            Random64.initStatic();
        }
        const l1 = Random64.tempLong1;
        const l2 = Random64.tempLong2;
        const l3 = Random64.tempLong3;
        const srl = Random64.shiftRightLong;

        //获取未使用的列表
        let mt: Long[];
        if (Random64.idleMtList.length > 0) {
            mt = Random64.idleMtList.pop();
        }
        else {
            mt = [];
            for (let i = 1; i < Random64.N; i++) {
                mt[i] = Long.fromBits(0, 0, false);
            }
        }

        //迭代产生初始数值
        mt[0] = Long.fromAny(seed, mt[0]);
        for (let i = 1; i < Random64.N; i++) {
            mt[i] = mt[i - 1].xor(mt[i - 1].shiftRight(srl, l1), l2).mul(Random64.F, l3).add(i, mt[i]);
        }

        this.mt = mt;
        this.index = Random64.N;
    }

    /**释放 */
    public destroy(): void {
        if (this.mt) {
            Random64.idleMtList.push(this.mt);
            this.mt = undefined;
        }
    }

    /**翻转两次 */
    private twist(): void {
        const M = Random64.M;
        const N = Random64.N;
        const A = Random64.A;
        const MASK_UPPER = Random64.MASK_UPPER;
        const MASK_LOWER = Random64.MASK_LOWER;
        const ONE = Long.ONE;

        const l1 = Random64.tempLong1;
        const l2 = Random64.tempLong2;
        const l3 = Random64.tempLong3;
        const l4 = Random64.tempLong4;
        const l5 = Random64.tempLong5;

        const mt = this.mt;

        for (let i = 0; i < N; i++) {
            const x1 = mt[i].and(MASK_UPPER, l1);
            const x2 = mt[(i + 1) % N].and(MASK_LOWER, l2);
            const x = x1.add(x2, l3);
            let xA = x.shiftRight(1, l4);
            if (!x.and(ONE, l5).isZero()) {
                xA = xA.xor(A, l1);
            }
            mt[i] = mt[(i + M) % N].xor(xA, mt[i]);
        }

        this.index = 0;
    }

    /**
     * 获取一个随机数
     * @param mod 限制
     * @param save 存储结果
     */
    public randomByMod(mod: any, save?: Long): Long {
        const l1 = Random64.tempLong1;
        const l2 = Random64.tempLong2;
        const l3 = Random64.tempLong3;

        //需要旋转
        if (this.index >= Random64.N) {
            this.twist();
        }

        //开始迭代出数值
        let y = this.mt[this.index++];
        y = y.xor(y.shiftRight(Random64.U, l1).and(Random64.D, l2), l3);
        y = y.xor(y.shiftLeft(Random64.S, l1).and(Random64.B, l2), l3);
        y = y.xor(y.shiftLeft(Random64.T, l1).and(Random64.C, l2), l3);
        y = y.xor(y.shiftRight(Random64.L, l1), l2);
        y = y.mod(Long.fromAny(mod, l1), l2);

        return y.clone(save);
    }

    /**
     * 获取一个随机数
     * @param limit 
     */
    public randomToNumber(mod: number): number {
        const l5 = Random64.tempLong5;
        this.randomByMod(mod, l5);
        return l5.toNumber();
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
        const dist = max + 1 - min;
        const rv = this.randomToNumber(dist);
        return rv + min;
    }
}