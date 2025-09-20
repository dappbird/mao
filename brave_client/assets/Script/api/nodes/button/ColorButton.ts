import { ApiUtils } from "../../utils/ApiUtils";
import { Button } from "./Button";

/**变色按钮 */
export class ColorButton extends Button {

    constructor(url: string, press?: number, normal?: number, hover?: number, disabled?: number) {
        super(url);
        const btn = this.sysButton;
        btn.transition = cc.Button.Transition.COLOR;
        btn.normalColor = ApiUtils.rgba(normal || 0xffffff);
        btn.pressedColor = ApiUtils.rgba(press || 0x6d6969);
        btn.hoverColor = ApiUtils.rgba(hover || 0xd5d5d5);
        btn.disabledColor = ApiUtils.rgba(disabled || 0xffffff);
    }
}