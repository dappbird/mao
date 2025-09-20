import { Button } from "./Button";

/**缩放按钮 */
export class ScaleButton extends Button {

    constructor(url: string, scale?: number) {
        super(url);
        const btn = this.sysButton;
        btn.transition = cc.Button.Transition.SCALE;
        btn.target = this;
        if (scale !== undefined) {
            btn.zoomScale = scale;
        }
    }
}