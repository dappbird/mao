import { ApiUtils } from '../../utils/ApiUtils';
import { MyNode } from '../MyNode';


/**文字 */
export class Label extends MyNode {
    /**默认字体 */
    public static readonly DEFAULT_FONT = 'Arial';
    /**描边大小 */
    public static readonly LabelStroke = 2;
    /**描边颜色 */
    public static readonly LabelStrokeColor = 0x5a2f2f;

    /**特殊设定过缓存模式 */
    protected cachedModeSetted = false;


    /**
     * 标签
     * @param text 
     * @param color 
     * @param fontSize 
     * @param isStroke 
     * @param strokeColor 
     * @param anchorX 
     * @param anchorY 
     */
    public constructor(text = '', color: number | cc.Color = 0xffffff, fontSize = 26, isStroke = false, strokeColor = Label.LabelStrokeColor, anchorX = 0.5, anchorY = 0.5) {
        super();
        this.anchorX = anchorX;
        this.anchorY = anchorY;
        this.color = (color instanceof cc.Color) ? color : ApiUtils.rgba(color);

        const t = this.addComponent(cc.Label);
        t.useSystemFont = true;
        t.string = text;
        t.overflow = cc.Label.Overflow.NONE;
        t.cacheMode = cc.Label.CacheMode.CHAR;
        // t.cacheMode = cc.Label.CacheMode.NONE;
        this.fontSize = Math.floor(fontSize) || 26;
        this.setStroke(isStroke ? Label.LabelStroke : 0, strokeColor);
        this.updateSize();
        this.sysForceUpdateRenderData();
    }

    /**获取系统字体 */
    public get sysLabel(): cc.Label {
        return this.getComponent(cc.Label);
    }

    /**字体大小 */
    public get fontSize() {
        return this.sysLabel.fontSize;
    }

    /**字体大小 */
    public set fontSize(size: number) {
        const sl = this.sysLabel;
        if (size > 0 && sl.fontSize !== size) {
            sl.fontSize = size;
            sl.lineHeight = size + 2;
            this.updateSize();
        }
    }

    /**字体 */
    public set font(fontName: string) {
        if (fontName) {
            const l = this.getComponent(cc.Label);
            if (fontName !== l.fontFamily) {
                l.fontFamily = fontName;
                this.updateSize();
            }
        }
    }

    /**字体 */
    public get font(): string {
        return this.sysLabel.fontFamily;
    }

    /**设置描边 */
    public setStroke(stroke?: number, color?: number): void {
        let needUpdateSize = false;
        let lo = this.getComponent(cc.LabelOutline);
        if (stroke) {
            if (!color && 0 !== color) {
                color = Label.LabelStrokeColor;
            }
            if (lo) {
                needUpdateSize = lo.width !== stroke;
            }
            else {
                lo = this.addComponent(cc.LabelOutline);
                needUpdateSize = true;
            }
            lo.width = stroke;
            lo.color = ApiUtils.rgba(color);
        }
        else {
            if (lo) {
                this.removeComponent(cc.LabelOutline);
                needUpdateSize = true;
            }
        }
        if (needUpdateSize) {
            this.updateSize();
        }
    }

    /**描边宽 */
    public get stroke() {
        const lo = this.getComponent(cc.LabelOutline);
        return lo ? lo.width : 0;
    }

    /**描边颜色 */
    public get strokeColor() {
        const lo = this.getComponent(cc.LabelOutline);
        return lo ? lo.color.toRGBValue() : 0;
    }

    /**字符串 */
    public get text() {
        return this.sysLabel.string;
    }

    /**字符串 */
    public set text(v: string) {
        if (this.sysLabel.string !== v) {
            this.sysLabel.string = v;
            this.updateSize();
        }
    }

    /**更新大小 */
    public sysForceUpdateRenderData(): void {
        const sl = this.sysLabel as any;
        if (sl._forceUpdateRenderData) {
            sl._forceUpdateRenderData();
        }
    }

    /**更新大小 */
    public updateSize(): void {
        // const sl = this.sysLabel as any;
        // if (sl._forceUpdateRenderData) {
        //     sl._forceUpdateRenderData();
        // }
    }

    /**粗体 */
    public get bold() {
        return this.sysLabel.enableBold;
    }

    /**粗体 */
    public set bold(v: boolean) {
        v = v === true;
        if (this.sysLabel.enableBold !== v) {
            this.sysLabel.enableBold = v;
            this.updateSize();
        }
    }

    /**斜体 */
    public get italic() {
        return this.sysLabel.enableItalic;
    }

    /**斜体 */
    public set italic(v: boolean) {
        this.sysLabel.enableItalic = v === true;
    }

    /**下划线 */
    public get underline() {
        return this.sysLabel.enableUnderline;
    }

    /**下划线 */
    public set underline(v: boolean) {
        if (Label.setUnderLineEnable(this, v)) {
            this.updateSize();
        }
    }

    /**设置缓存模式 */
    public setCacheMode(mode: cc.Label.CacheMode, setFlag = false): void {
        const l = this.getComponent(cc.Label);
        if (l) {
            l.cacheMode = mode;
            if (setFlag) {
                this.cachedModeSetted = true;
            }
        }
    }

    /////////////////////
    /**设置下划线 */
    public static setUnderLineEnable(label: cc.Label | cc.Node, v: boolean): boolean {
        if (!label) {
            return false;
        }

        const nodeLabel = label;

        if (label instanceof cc.Node) {
            label = label.getComponent(cc.Label);
            if (!label) {
                return false;
            }
        }

        const sl = label as cc.Label;
        sl.enableUnderline = v;

        //恢复缓存模式
        if (nodeLabel instanceof Label && !nodeLabel.cachedModeSetted) {
            if (v) {
                sl.cacheMode = cc.Label.CacheMode.BITMAP;
            }
            else {
                sl.cacheMode = cc.Label.CacheMode.CHAR;
            }
        }

        return true;
    }
}