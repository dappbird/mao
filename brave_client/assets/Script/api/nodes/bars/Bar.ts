import { MathUtils } from "../../math/MathUtils";
import { Image9 } from "../Image9";

/**线性进度条 默认从左到右，从上到下 */
export class Bar extends Image9 {
    /**进度条初始宽 */
    protected barInitWidth = 0;
    /**进度条初始高 */
    protected barInitHeight = 0;
    /**垂直 */
    protected portrait = false;
    /**反向 */
    protected reverse = false;
    /**进度值 */
    protected barValue = 0;

    constructor(url: string, width?: number, height?: number, portrait = false, reverse = false) {
        super(url, width, height);
        this.portrait = portrait;
        this.reverse = reverse;
        this.anchorX = portrait ? 0.5 : (reverse ? 1 : 0);
        this.anchorY = portrait ? (reverse ? 1 : 0) : 0.5;
        this.barInitWidth = this.width;
        this.barInitHeight = this.height;
    }

    /**进度值 */
    public set value(v: number) {
        this.barValue = MathUtils.clamp(v, 0, 1);
        if (this.portrait) {
            this.height = this.barValue * this.barInitHeight;
        }
        else {
            this.width = this.barValue * this.barInitWidth;
        }
    }

    /**进度值 */
    public get value() {
        return this.barValue;
    }
}