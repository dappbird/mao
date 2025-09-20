import { Loader } from "../../io/Loader";
import { Button } from "./Button";


/**精灵切换按钮 */
export class SpriteButton extends Button {

    constructor(url: string, press?: string, hover?: string, disabled?: string) {
        super(url);
        const btn = this.sysButton;
        btn.transition = cc.Button.Transition.SPRITE;

        if (this.sysImage && this.sysImage.spriteFrame !== btn.normalSprite) {
            btn.normalSprite = this.sysImage.spriteFrame;
        }

        if (press) {
            const spriteFrame = Loader.getTextureAsset(press, true) as cc.SpriteFrame;
            if (spriteFrame) {
                btn.pressedSprite = spriteFrame;
            }
        }

        if (hover) {
            const spriteFrame = Loader.getTextureAsset(hover, true) as cc.SpriteFrame;
            if (spriteFrame) {
                btn.hoverSprite = spriteFrame;
            }
        }

        if (disabled) {
            const spriteFrame = Loader.getTextureAsset(disabled, true) as cc.SpriteFrame;
            if (spriteFrame) {
                btn.disabledSprite = spriteFrame;
            }
        }
    }
}