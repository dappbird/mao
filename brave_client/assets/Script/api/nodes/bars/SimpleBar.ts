import { MyImage } from "../MyImage";
import { Bar } from "./Bar";
import { ProgressBar } from "./ProgressBar";


/**简易进度条 */
export class SimpleBar extends MyImage {
    /**进度条 */
    protected bar: ProgressBar;

    public constructor(bgUrl: string, barUrl: string) {
        super(bgUrl);
        const bar = this.bar = new ProgressBar(barUrl);
        bar.pos(0, 0);
        this.addChildAtOrder(bar, 1);
        if (bar.width !== this.width) {
            bar.scaleX = this.width / bar.width;
        }
    }

    /**获取进度条 */
    public getBar(): ProgressBar {
        return this.bar;
    }

    /**进度值 */
    public set value(v: number) {
        this.bar.value = v;
    }

    /**进度值 */
    public get value() {
        return this.bar.value;
    }
}