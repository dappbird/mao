import { Loader } from "../../io/Loader";
import { MathUtils } from "../../math/MathUtils";
import { MyNode } from "../MyNode"

/**非进度条 */
export class ProgressBar extends MyNode {

    constructor(url: string | cc.Sprite, width?: number, height?: number, totalLength?: number, mode = cc.ProgressBar.Mode.HORIZONTAL, progress = 1, reverse = false) {
        super();
        const bar = this.addComponent(cc.ProgressBar);
        bar.mode = cc.ProgressBar.Mode.FILLED;
        bar.progress = progress;
        bar.reverse = reverse === true;

        //设置精灵
        if (url instanceof cc.Sprite) {
            bar.barSprite = url;
            this.removeComponent(cc.Sprite);
        }
        else {
            const sysImg = this.getComponent(cc.Sprite) || this.addComponent(cc.Sprite);
            const asset = Loader.getTextureAsset(url, true) as cc.SpriteFrame;
            if (asset) {
                sysImg.spriteFrame = asset;
            }

            switch (mode) {
                case cc.ProgressBar.Mode.FILLED:
                    sysImg.type = cc.Sprite.Type.FILLED;
                    sysImg.fillType = cc.Sprite.FillType.RADIAL;
                    sysImg.fillStart = 0;
                    sysImg.fillRange = 1;
                    sysImg.fillCenter.x = sysImg.fillCenter.y = 0.5;
                    break;
                case cc.ProgressBar.Mode.HORIZONTAL:
                    sysImg.type = cc.Sprite.Type.FILLED;
                    sysImg.fillStart = 0;
                    sysImg.fillRange = 1;
                    sysImg.fillType = cc.Sprite.FillType.HORIZONTAL;
                    break;
                case cc.ProgressBar.Mode.VERTICAL:
                    sysImg.type = cc.Sprite.Type.FILLED;
                    sysImg.fillStart = 0;
                    sysImg.fillRange = 1;
                    sysImg.fillType = cc.Sprite.FillType.VERTICAL;
                    break;
            }

            bar.barSprite = sysImg;
        }

        //宽高
        if (width) {
            this.width = width
        }
        else if (!this.width) {
            this.width = bar.barSprite.node.width;
        }
        if (height) {
            this.height = height
        }
        else if (!this.height) {
            this.height = bar.barSprite.node.height;
        }

        //进度
        if (!totalLength) {
            switch (mode) {
                case cc.ProgressBar.Mode.FILLED:
                    totalLength = 1;
                    break;
                case cc.ProgressBar.Mode.HORIZONTAL:
                    totalLength = this.width;
                    break;
                case cc.ProgressBar.Mode.VERTICAL:
                    totalLength = this.height;
                    break;
            }
        }
        bar.totalLength = totalLength;
    }

    /**系统进度条 */
    public get sysBar() {
        return this.getComponent(cc.ProgressBar);
    }

    /**进度值 */
    public set value(v: number) {
        this.sysBar.progress = MathUtils.clamp(v, 0, 1);
        const sysImg = this.getComponent(cc.Sprite);
        sysImg.fillRange = this.sysBar.progress;
    }

    /**进度值 */
    public get value() {
        return this.sysBar.progress;
    }
}