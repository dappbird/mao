import { ITimer } from "../../timer/ITimer";


/**
 * 文字工具
 */
export class LabelUtils {
    /**默认字体 */
    public static DEFAULT_FONT: cc.Font = null;
    /**上次清空的帧 */
    private static clearCacheCharFrame = 0;
    /**清空缓存后需要还原的控件 */
    private static clearCacheCharLabel: cc.Label[] = [];
    /**清空缓存后需要还原的控件 */
    private static clearCacheCharRichText: cc.RichText[] = [];


    /**
     * 初始化
     */
    public static init(): void {
        this.extendRichTextOpacity();
    }



    /**
    * richtext支持半透明
    */
    private static extendRichTextOpacity(): void {
        const sys = (cc.RichText.prototype as any)._applyTextAttribute;
        (cc.RichText.prototype as any)._applyTextAttribute = function (labelNode: cc.Node, v: string, force: boolean) {
            labelNode.opacity = 255;        //引擎底层节点复用，需要重置
            sys.call(this, labelNode, v, force);
            const index = (labelNode as any)._styleIndex;
            if (this._textArray[index]) {
                const textStyle = this._textArray[index].style;
                if (textStyle && textStyle.color && textStyle.color.length > 7) {
                    const c = textStyle.color.substring(textStyle.color.length - 2);
                    const opacity = parseInt('0x' + c);
                    labelNode.opacity = opacity;
                }
            }
        }
    }


    /**
    * 设置label字符串的缓存模式
    * @param node 
    * @param mode 
    */
    public static updateCacheMode(node: cc.Node, mode = cc.Label.CacheMode.CHAR): void {
        const df = this.DEFAULT_FONT;
        const ls = node.getComponentsInChildren(cc.Label);
        if (ls) {
            for (let i = ls.length - 1; i >= 0; i--) {
                const label = ls[i];
                if (!label.font && df) {
                    if (!label.getComponent(cc.LabelOutline)) {
                        label.font = df;
                    }
                }
                label.cacheMode = mode;
            }
        }

        const ls2 = node.getComponentsInChildren(cc.RichText);
        if (ls2) {
            for (let i = ls2.length - 1; i >= 0; i--) {
                const label = ls2[i];
                if (!label.font && df) {
                    if (!label.getComponent(cc.LabelOutline)) {
                        label.font = df;
                    }
                }
                label.cacheMode = mode;
            }
        }
    }


    /**
     * 检测混存图满并释放
     * @param ratio 
     */
    public static checkCacheImageFullAndReset(ratio = 0.8627): void {
        if (0 === this.clearCacheCharFrame) {
            const r = this.getCharCacheImageUseRatio();
            if (r >= ratio) {
                // cc.log('clearCharCache: ' + r);
                this.clearCharCache();
            }
        }
    }


    /**
     * 缓存图使用比率
     */
    public static getCharCacheImageUseRatio(): number {
        const sa = (cc.Label as any)._shareAtlas;
        if (sa) {
            const curv = sa._nexty;
            const maxv = sa._height;
            if (typeof (curv) === 'number' && typeof (maxv) === 'number') {
                const r = curv / maxv;
                return r;
            }
        }
        return 0;
    }


    /**
     * 清空缓存图
     */
    public static clearCharCache(): void {

        //TODO 为了看dc
        if (1 < 2) {
            return;
        }


        cc.Label.clearCharCache();

        const canvas = cc.Canvas.instance;
        if (!canvas) {
            return;
        }

        if (0 === this.clearCacheCharFrame) {
            ITimer.frameLoop(1, this, this.resetLabelCacheMode);
        }
        this.clearCacheCharFrame = ITimer.getFrame();

        //文字
        {
            const labels = canvas.getComponentsInChildren(cc.Label);
            if (labels) {
                for (let i = labels.length - 1; i >= 0; i--) {
                    const label = labels[i];
                    if (label.isValid && label.cacheMode !== cc.Label.CacheMode.NONE) {
                        label.cacheMode = cc.Label.CacheMode.NONE;
                        this.clearCacheCharLabel.push(label);
                    }
                }
            }
        }

        //富文本
        {
            const richTexts = canvas.getComponentsInChildren(cc.RichText);
            if (richTexts) {
                for (let i = richTexts.length - 1; i >= 0; i--) {
                    const richText = richTexts[i];
                    if (richText.isValid && richText.cacheMode !== cc.Label.CacheMode.NONE) {
                        richText.cacheMode = cc.Label.CacheMode.NONE;
                        this.clearCacheCharRichText.push(richText);
                    }
                }
            }
        }
    }


    /**
     * 重置缓存模式
     */
    private static resetLabelCacheMode(): void {
        if (ITimer.getFrame() - this.clearCacheCharFrame <= 1) {
            return;
        }

        this.clearCacheCharFrame = 0;
        ITimer.clear(this, this.resetLabelCacheMode);

        //文字
        {
            const list = this.clearCacheCharLabel;
            for (let i = list.length - 1; i >= 0; i--) {
                if (list[i].isValid) {
                    list[i].cacheMode = cc.Label.CacheMode.CHAR;
                }
            }
            list.length = 0;
        }

        //富文本
        {
            const list = this.clearCacheCharRichText;
            for (let i = list.length - 1; i >= 0; i--) {
                if (list[i].isValid) {
                    list[i].cacheMode = cc.Label.CacheMode.CHAR;
                }
            }
            list.length = 0;
        }
    }
}