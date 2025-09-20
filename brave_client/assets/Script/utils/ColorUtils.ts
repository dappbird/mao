

/**
 * 工具-颜色
 */
export abstract class ColorUtils {
    /**缓存灰度值的地方 */
    public static GRAY_COLOR_BUF = cc.color(0, 0, 0);


    /**
     * 获取灰度色
     * @param color 
     * @param out 
     */
    public static getGrayColor(color: cc.Color, out = this.GRAY_COLOR_BUF): cc.Color {
        const c = color.r * 0.299 + color.g * 0.587 + color.b * 0.114;
        out.r = c;
        out.g = c;
        out.b = c;
        out.a = color.a;
        return out;
    }


    /**
     * 给富文本加颜色
     * @param v 
     * @param color 
     */
    public static addRichTextColor(v: string, color: cc.Color | string): string {
        let content = '<color=#';
        content += (color instanceof cc.Color) ? color.toHEX() : color;
        content += '>' + v + '</color>';
        return content;
    }
    /**
     * 给富文本加描边
     * @param v 
     * @param color 
     */
    public static addRichTextOutline(v: string, color: cc.Color | string, width: number): string {
        let content = '<outline color=';
        content += (color instanceof cc.Color) ? color.toHEX() : color;
        content += ' width=' + width + '>' + v + '< /outline>';
        return content;
    }


    /**
     * 颜色
     * @param color 
     * @returns 
     */
    public static rgba(color: number): cc.Color {
        const b = color & 0xff;
        const g = (color >> 8) & 0xff;
        const r = (color >> 16) & 0xff;
        let a = (color >> 24) & 0xff;
        if (a === 0) {
            a = 255;
        }
        return cc.color(r, g, b, a);
    }
}