import { MyNode } from './MyNode'
import { MyImage } from './MyImage'
import { Label } from './label/Label';
import { IAsync } from '../event/IAsync';
import { E_AsyncEvent } from '../../game/E_AsyncEvent';
import { Spine } from './Spine';
import { Ani, E_AniPlayType } from './Ani';
import { Loader } from '../io/Loader';
import { ApiUtils } from '../utils/ApiUtils';
import { Button } from './button/Button';
import { ScaleButton } from './button/ScaleButton';
import { SpriteButton } from './button/SpriteButton';
import { BigImage } from './BigImage';

/**富文本 */
export class Html extends MyImage {
    /**换行标志 */
    private static readonly NEW_ROW_FLAG = '\\n';
    /**类型起始标志 */
    private static readonly START_FLAGS = [
        '<color>',
        '<fontSize>',
        '<stroke>',
        '<bold>',
        '<italic>',
        '<underline>',
        '<click>',
        '<image>',
        '<animation>',
        '<align>',
        '<valign>',
        '<font>',
        Html.NEW_ROW_FLAG
    ];
    /**类型结束标志 */
    private static readonly END_FLAGS = [
        '</color>',
        '</fontSize>',
        '</stroke>',
        '</bold>',
        '</italic>',
        '</underline>',
        '</click>',
        '</image>',
        '</animation>',
        '</align>',
        '</valign>',
        '</font>',
    ];

    /**堆栈-颜色 */
    private static readonly colorStack: number[] = [];
    /**堆栈-字体 */
    private static readonly fontStack: string[] = [];
    /**堆栈-字号 */
    private static readonly fontSizeStack: number[] = [];
    /**堆栈-描边厚度 */
    private static readonly strokeSizeStack: number[] = [];
    /**堆栈-描边颜色 */
    private static readonly strokeColorStack: number[] = [];
    /**堆栈-粗体 */
    private static readonly boldStack: boolean[] = [];
    /**堆栈-斜体 */
    private static readonly italicStack: boolean[] = [];
    /**堆栈-下划线 */
    private static readonly underlineStack: boolean[] = [];
    /**堆栈-可点击 */
    private static readonly clickStack: string[] = [];
    /**堆栈-横向对其方式 */
    private static readonly alignStack: string[] = [];
    /**堆栈-纵向对其方式 */
    private static readonly valignStack: string[] = [];

    /**限宽 */
    private static limitWidth = 0;
    /**行间距 */
    private static rowSpace = 0;
    /**参数结束位置 */
    private static paramEndIndex = 0;
    /**当前父节点 */
    private static currentHtml: Html;
    /**行所有的节点 */
    private static htmlRowNodes: MyNode[] = [];
    /**到达的位置Y */
    private static htmlNodePosY = 0;
    /**最大宽度 */
    private static htmlNodeMaxWidth = 0;
    /**局部空行计数 */
    private static htmlEmptyRowCount = 0;


    /**设置字体（暂时没用） */
    public static setFont(html: string, font: string): string {
        return '<font>"' + font + '"' + html + '</font>';
    }

    /**设置颜色 */
    public static setColor(html: string, color: string): string {
        return '<color>"' + color + '"' + html + '</color>';
    }

    /**设置字号 */
    public static setFontSize(html: string, fontSize: number): string {
        return '<fontSize>"' + fontSize + '"' + html + '</fontSize>';
    }

    /**设置粗体 */
    public static setBold(html: string, bold: boolean): string {
        return '<bold>"' + bold + '"' + html + '</bold>';
    }

    /**设置斜体 */
    public static setItalic(html: string, italic: boolean): string {
        return '<italic>"' + italic + '"' + html + '</italic>';
    }

    /**设置点击信息 */
    public static setUnderline(html: string, underline: boolean): string {
        return '<underline>"' + underline + '"' + html + '</underline>';
    }

    /**设置描边 */
    public static setStroke(html: string, size?: number, color?: number): string {
        return '<stroke>"' + (size || Label.LabelStroke) + ',' + (color || Label.LabelStrokeColor) + '"' + html + '</stroke>';
    }

    /**设置点击信息 */
    public static setClick(html: string, click: string): string {
        return '<click>"' + click + '"' + html + '</click>';
    }

    /**添加新行 */
    public static newRow(html): string {
        return html + this.NEW_ROW_FLAG;
    }

    /**设置颜色和字号 */
    public static setColorAndFontSize(html: string, color: string, fontSize: number): string {
        return this.setColor(this.setFontSize(html, fontSize), color);
    }

    /**获取带颜色的字符串 */
    public static setString(html: string, color?: string, fontSize?: number, strokeSize?: number, strokeColor?: number, bold?: boolean, italic?: boolean, click?: string): string {
        let v = html;
        if (color) {
            v = this.setColor(v, color);
        }
        if (fontSize) {
            v = this.setFontSize(v, fontSize);
        }
        if (click) {
            v = this.setClick(v, click);
        }
        if (strokeSize || strokeColor !== undefined) {
            v = this.setStroke(v, strokeSize || Label.LabelStroke, strokeColor || Label.LabelStrokeColor);
        }
        if (bold !== undefined) {
            v = this.setBold(v, bold !== false);
        }
        if (italic !== undefined) {
            v = this.setItalic(v, italic !== false);
        }
        return v;
    }

    /**设置水平对齐 left center right*/
    public static setAlign(html: string, align: string): string {
        return '<align>"' + align + '"' + html + '</align>';
    }

    /**设置垂直对齐 top center bottom*/
    public static setValign(html: string, valign: string): string {
        return '<valign>"' + valign + '"' + html + '</valign>';
    }

    /**获取图片描述(也可为按钮) */
    public static getImage(src: string, w?: number, h?: number, selUrl?: string, click?: string, name?: string): string {
        let html = '<image>"src=' + src;
        if (w) {
            html += ',w=' + w;
        }
        if (h) {
            html += ',h=' + h;
        }
        if (name) {
            html += ',name=' + name;
        }
        if (click) {
            html += ',click=' + click;
        }
        if (selUrl) {
            html += ',sel=' + selUrl;
        }
        html += '"</image>';
        return html;
    }

    /**获取骨骼动画 */
    public static getSpine(url: string, action: string, w?: number, h?: number, name?: string): string {
        let html = '<animation>"spine=true,';
        html += 'group=' + url + ',action=' + action;
        if (w) {
            html += ',w=' + w;
        }
        if (h) {
            html += ',h=' + h;
        }
        if (name) {
            html += ',name=' + name;
        }
        html += '"</animation>';
        return html;
    }

    /**获取帧动画 */
    public static getAnimation(url: string, action: string, w?: number, h?: number, name?: string): string {
        let html = '<animation>"spine=false,';
        html += 'group=' + url + ',action=' + action;
        if (w) {
            html += ',w=' + w;
        }
        if (h) {
            html += ',h=' + h;
        }
        if (name) {
            html += ',name=' + name;
        }
        html += '"</animation>';
        return html;
    }

    /**重置所有参数 */
    private static reset(): void {
        this.colorStack.length = 0;
        this.fontStack.length = 0;
        this.fontSizeStack.length = 0;
        this.strokeSizeStack.length = 0;
        this.strokeColorStack.length = 0;
        this.boldStack.length = 0;
        this.italicStack.length = 0;
        this.underlineStack.length = 0;
        this.clickStack.length = 0;
        this.alignStack.length = 0;
        this.valignStack.length = 0;

        this.htmlNodePosY = 0;
        this.htmlNodeMaxWidth = 0;
        this.htmlRowNodes.length = 0;
        this.htmlEmptyRowCount = 0;
    }

    /**获取参数 */
    private static getParam(htmlStr: string, startIndex: number, endFlag: string): string {
        const idx1 = htmlStr.indexOf('"', startIndex);
        if (idx1 === -1) {  //没有开始标志
            this.paramEndIndex = startIndex;
            return;
        }

        const idx2 = htmlStr.indexOf('"', idx1 + 1);
        if (idx2 === -1) {  //没有结束标志
            this.paramEndIndex = idx1 + 1;
            if (endFlag === '</bold>'
                || endFlag === '</italic>') {
                return 'true';
            }
            return;
        }

        const endIdx = htmlStr.indexOf(endFlag, idx1 + 1);
        if (endIdx > idx2 || endIdx === -1) {   //正常情况返回
            this.paramEndIndex = idx2 + 1;
            return htmlStr.substring(idx1 + 1, idx2);
        }

        this.paramEndIndex = endIdx;
    }

    /**解析字符串 */
    private static parseHtml(strv: string, html: Html): void {
        strv = strv.replace(/[\r\n]/g, this.NEW_ROW_FLAG);      //去掉系统的回车换行
        //重置参数
        this.reset();
        this.fontSizeStack.push(html.htmlFontSize);
        this.colorStack.push(html.htmlColor);
        this.alignStack.push(html.htmlAlign);
        this.valignStack.push(html.htmlValign);
        this.limitWidth = html.htmlLimitWidth;
        this.rowSpace = html.htmlRowSpace;
        this.currentHtml = html;

        //开始解析
        const htmlStr = strv || '';
        const startFlags = this.START_FLAGS;
        const endFlags = this.END_FLAGS;
        let curParseIndex = 0;

        while (curParseIndex < htmlStr.length) {
            //最先碰到的标志
            let minIndex = -1;
            let minFlag = '';
            let isFlagInStart = true;
            let flagIndex = -1;

            for (let i = 0; i < startFlags.length; i++) {
                const idx = htmlStr.indexOf(startFlags[i], curParseIndex);
                if (idx >= 0 && (minIndex === -1 || minIndex > idx)) {
                    minIndex = idx;
                    minFlag = startFlags[i];
                    flagIndex = i;
                }
            }
            for (let i = 0; i < endFlags.length; i++) {
                const idx = htmlStr.indexOf(endFlags[i], curParseIndex);
                if (idx >= 0 && (minIndex === -1 || minIndex > idx)) {
                    minIndex = idx;
                    minFlag = endFlags[i];
                    isFlagInStart = false;
                    flagIndex = i;
                }
            }

            //已经解析到末尾
            if (minIndex === -1) {
                this.parseLabel(htmlStr.substring(curParseIndex));
                curParseIndex = htmlStr.length;
                break;
            }

            //遇到标志之前还有其他字符串
            if (minIndex > curParseIndex) {
                this.parseLabel(htmlStr.substring(curParseIndex, minIndex));
                curParseIndex = minIndex;
            }

            //解析标志
            if (isFlagInStart) {
                //处理换行
                if (minFlag === this.NEW_ROW_FLAG) {
                    this.toNextRow();
                    curParseIndex = minIndex + minFlag.length;
                    continue;
                }

                //解析参数    
                let param = this.getParam(htmlStr, minIndex + minFlag.length, endFlags[flagIndex]);
                if (param) {
                    param = param.trim();
                    if (param.length === 0) {
                        param = undefined;
                    }
                }

                switch (minFlag) {
                    case '<color>':
                        this.colorStack.push(param ? parseInt(param) : html.htmlColor);
                        break;

                    case '<fontSize>':
                        this.fontSizeStack.push(parseInt(param) || html.htmlFontSize);
                        break;

                    case '<stroke>':
                        if (param) {
                            const vs = param.split(",");
                            if (vs.length >= 2) {
                                try {
                                    const size = parseInt(vs[0]);
                                    this.strokeSizeStack.push(size);
                                    this.strokeColorStack.push(parseInt(vs[1]));
                                }
                                catch (e) {
                                    console.error('html stroke param error:', param, e);
                                }
                            }
                        }
                        break;

                    case '<bold>':
                        this.boldStack.push(param !== 'false');
                        break;

                    case '<italic>':
                        this.italicStack.push(param !== 'false');
                        break;

                    case '<underline>':
                        this.underlineStack.push(param !== 'false');
                        break;

                    case '<click>':
                        this.clickStack.push(param || 'undefined click');
                        break;

                    case '<image>':
                        if (param) {
                            this.parseImage(param);
                        }
                        break;

                    case '<animation>':
                        if (param) {
                            this.parseAnimation(param);
                        }
                        break;

                    case '<align>':
                        this.alignStack.push(param || 'left');
                        break;

                    case '<valign>':
                        this.valignStack.push(param || 'center');
                        break;

                    case '<font>':
                        this.fontStack.push(param || Label.DEFAULT_FONT);
                        break;

                    default:
                        console.error('html not parse start flag:', minFlag);
                        break;
                }

                //后移到参数结束位置
                curParseIndex = this.paramEndIndex;
            }
            else {
                switch (minFlag) {
                    case '</color>':
                        this.colorStack.pop();
                        break;

                    case '</fontSize>':
                        this.fontSizeStack.pop();
                        break;

                    case '</stroke>':
                        this.strokeColorStack.pop();
                        this.strokeSizeStack.pop();
                        break;

                    case '</bold>':
                        this.boldStack.pop();
                        break;

                    case '</italic>':
                        this.italicStack.pop();
                        break;

                    case '</underline>':
                        this.underlineStack.pop();
                        break;

                    case '</click>':
                        this.clickStack.pop();
                        break;

                    case '</align>':
                        this.alignStack.pop();
                        break;

                    case '</valign>':
                        this.valignStack.pop();
                        break;

                    case '</font>':
                        this.fontStack.pop();
                        break;

                    //在开始那边处理了
                    case '</image>':
                    case '</animation>':
                        break;

                    default:
                        console.error('html not parse end flag:', minFlag);
                        break;
                }

                //进入下一循环
                curParseIndex = minIndex + minFlag.length;
            }
        }

        //记录总大小
        this.addShowHtml(undefined);
        html.width = this.htmlNodeMaxWidth;
        html.height = this.htmlNodePosY;
        this.reset();
    }

    /**进入下一行 */
    private static toNextRow(): void {
        this.addShowHtml(undefined);
    }

    /**解析成Label */
    private static parseLabel(html: string): void {
        if (!html || html.length <= 0) {
            return;
        }
        if (html === this.NEW_ROW_FLAG) {
            return;
        }

        const myself = this;
        const currentHtml = myself.currentHtml;
        const color = myself.colorStack.length > 0 ? myself.colorStack[myself.colorStack.length - 1] : currentHtml.htmlColor;
        const fontSize = myself.fontSizeStack.length > 0 ? myself.fontSizeStack[myself.fontSizeStack.length - 1] : currentHtml.htmlFontSize;
        const strokeSize = myself.strokeSizeStack.length > 0 ? myself.strokeSizeStack[myself.strokeSizeStack.length - 1] : 0;
        const strokeColor = myself.strokeColorStack.length > 0 ? myself.strokeColorStack[myself.strokeColorStack.length - 1] : Label.LabelStrokeColor;
        const bold = myself.boldStack.length > 0 ? myself.boldStack[myself.boldStack.length - 1] : false;
        const italic = myself.italicStack.length > 0 ? myself.italicStack[myself.italicStack.length - 1] : false;
        const underline = myself.underlineStack.length > 0 ? myself.underlineStack[myself.underlineStack.length - 1] : false;
        const click = myself.clickStack.length > 0 ? myself.clickStack[myself.clickStack.length - 1] : undefined;

        const label = new Label(html, color, fontSize);
        label.bold = bold;
        label.italic = italic;
        label.underline = underline;
        if (strokeSize > 0 && strokeColor) {
            label.setStroke(strokeSize, strokeColor);
        }
        else if (bold || italic) {
            label.font = Label.DEFAULT_FONT;
        }
        label.sysForceUpdateRenderData();
        myself.addShowHtml(label);
    }

    /**解析图片 */
    private static parseImage(html: string): void {
        const myself = this;
        const currentHtml = myself.currentHtml;

        let w = 0;
        let h = 0;
        let name: string;
        let click: string;

        let src: string;
        let sel: string;

        const ps = html.split(",");
        for (let i = 0; i < ps.length; i++) {
            const vs = ps[i].split('=');
            if (vs.length < 2) {
                continue;
            }
            const k = vs[0].trim();
            const v = vs[1].trim();
            try {
                switch (k) {
                    case 'name': name = v; break;
                    case 'click': click = v; break;
                    case 'w': w = parseFloat(v); break;
                    case 'h': h = parseFloat(v); break;
                    case 'src': src = v; break;
                    case 'sel': sel = v; break;
                    default:
                        console.error('unknown image html param:', k);
                        break;
                }
            }
            finally {
            }
        }
        if (!src) {
            console.error('unknown image url:', html);
            return;
        }
        if (!Loader.getTextureAsset(src) && !BigImage.isExist(src)) {
            console.error('unknown image res:', html);
            return;
        }

        //创建图片或者按钮
        if (sel && !Loader.getTextureAsset(sel)) {
            sel = undefined;
        }
        if (!click && myself.clickStack.length > 0) {
            click = myself.clickStack[myself.clickStack.length - 1];
        }

        let img: MyNode;
        if (click) {
            const clickFunc = () => {
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.HtmlItemClick), currentHtml, click, name, img);
            };
            if (sel) {
                img = new SpriteButton(src, sel);
            }
            else {
                img = new ScaleButton(src);
            }
            (img as Button).addClickEvent(currentHtml, clickFunc);
        }
        else {
            img = new MyImage(src);
        }
        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.HtmlItemCreate), currentHtml, name, img);

        //设置大小
        if (w || h) {
            if (w && h) {
                img.width = w;
                img.height = h;
            }
            else {
                if (w) {
                    img.height *= w / img.width;
                    img.width = w;
                }
                else {
                    img.width *= h / img.height;
                    img.height = h;
                }
            }
        }

        //放入行显示
        myself.addShowHtml(img);
    }

    /**解析动画 */
    private static parseAnimation(html: string): void {
        const myself = this;
        const currentHtml = myself.currentHtml;

        let w = 0;
        let h = 0;
        let name: string;
        let click: string;

        let isSpine = false;
        let group: string;
        let action: string;
        let interval: number;

        const ps = html.split(",");
        for (let i = 0; i < ps.length; i++) {
            const vs = ps[i].split('=');
            if (vs.length < 2) {
                continue;
            }
            const k = vs[0].trim();
            const v = vs[1].trim();
            try {
                switch (k) {
                    case 'name': name = v; break;
                    case 'click': click = v; break;
                    case 'w': w = parseFloat(v); break;
                    case 'h': h = parseFloat(v); break;
                    case 'spine': isSpine = v === 'true'; break;
                    case 'group': group = v; break;
                    case 'action': action = v; break;
                    case 'interval': interval = parseFloat(v); break;
                    default:
                        console.error('unknown animation html param:', k);
                        break;
                }
            }
            finally {
            }
        }
        if (!click && myself.clickStack.length > 0) {
            click = myself.clickStack[myself.clickStack.length - 1];
        }
        if (!name && group) {
            name = group;
        }

        //判断条件
        if (!(w && h)) {
            if (isSpine) {
                console.error('unknown spine size in html param:', html);
                return;
            }
            if (!Ani.isLoaded(group)) {
                console.error('animation must be loaded before create html:', html);
                return;
            }
            const aw = Ani.getAniWidth(group, action);
            const ah = Ani.getAniHeight(group, action);
            if (aw && ah) {
                if (w) {
                    h *= w / aw;
                }
                else {
                    w *= h / ah;
                }
            }
        }

        //创建具体的
        let spine: Spine;
        let animation: Ani;
        let img: MyNode;
        if (click) {
            img = new ScaleButton('empty');
            (img as Button).addClickEvent(currentHtml, () => {
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.HtmlItemClick), currentHtml, click, name, isSpine ? spine : animation);
            });
        }
        else {
            img = new MyImage('empty');
        }
        img.width = w;
        img.height = h;
        myself.addShowHtml(img); //放入行显示

        if (isSpine) {
            Spine.createAsync(group, (sp: Spine) => {
                if (!sp) {
                    return;
                }
                spine = sp;
                sp.pos(img.width * 0.5, img.height);
                sp.play(action, true, interval);
                img.addChildAtOrder(sp, 1);
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.HtmlItemCreate), currentHtml, name, spine);
            }, img);
        }
        else {
            Ani.createAsync(group, action, (ani: Ani) => {
                if (!ani) {
                    return;
                }
                animation = ani;
                animation.pos(img.width * 0.5, img.height * 0.5);
                const scale = Math.min(img.width / ani.width, img.height / ani.height);
                animation.scale = scale;
                img.addChildAtOrder(animation, 1);
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.HtmlItemCreate), currentHtml, name, animation);
            }, img, E_AniPlayType.Loop, interval);
        }
    }

    /**切小字符串显示 */
    private static cutLabel(label: Label, rowWidth: number): Label {
        const txt = label.text;
        let hi = txt.length;
        const leftWidth = this.limitWidth - rowWidth;
        const autow = Math.ceil(this.currentHtml.htmlFontSize >> 3);

        let len = 0;
        let lo = 0;
        let labelw = 0;

        while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            if (mid > 0) {
                label.text = txt.substring(0, mid);
                label.sysForceUpdateRenderData();
                labelw = Math.ceil(label.width) - leftWidth;
                if (1 <= labelw && labelw <= autow) {
                    len = mid;
                    break;
                }
                if (labelw < 0) {
                    lo = mid + 1;
                }
                else {
                    hi = mid - 1;
                }
            }
            else {
                if (rowWidth === 0) {  //一整行只显示字的情况下，至少放下一个字
                    len = 1;
                }
                break;
            }
        }

        if (lo >= hi) {
            len = lo - 1;
        }

        //放入截取的字符串
        if (len > 0) {
            //标点符号不在新行起始位置                   
            const nextChar = txt.substring(len, len + 1);
            if (nextChar === '.'
                || nextChar === ','
                || nextChar === ':'
                || nextChar === '!'
                || nextChar === '%'
                || nextChar === ')'
                || nextChar === '?'
                || nextChar === '，'
                || nextChar === '。'
                || nextChar === '！'
                || nextChar === '？') {
                len++;
            }

            label.text = (len < txt.length ? txt.substring(0, len) : txt);
            label.sysForceUpdateRenderData();
            const labelWidth = Math.ceil(label.width);

            if (labelWidth > leftWidth) {
                const bg = new MyImage();
                bg.width = leftWidth;
                bg.height = label.height;
                this.htmlRowNodes.push(bg);
                this.currentHtml.addChildAtOrder(bg, 1);

                label.pos(0, 0);
                label.scaleX = leftWidth / labelWidth;
                bg.addChildAtOrder(label, 1);
            }
            else {
                this.htmlRowNodes.push(label);
                this.currentHtml.addChildAtOrder(label, 1);
            }

            if (len < txt.length) {
                const node = new Label(txt.substring(len), label.color.toRGBValue(), label.fontSize);
                node.bold = label.bold;
                node.italic = label.italic;
                node.setStroke(label.stroke, label.strokeColor);
                label = node;
            }
            else {
                label = undefined;
            }
        }

        return label;
    }

    /**显示出来 */
    private static addShowHtml(newNode: MyNode): void {
        const myself = this;
        const currentHtml = myself.currentHtml;
        const nodes = myself.htmlRowNodes;
        const valignFlag = 'mygame_my_html_valign';
        let needNextRow = newNode === undefined;

        //计算当前宽度
        let rowWidth = 0;
        for (let i = 0; i < nodes.length; i++) {
            rowWidth += Math.ceil(nodes[i].width);
        }

        let isRowFull = false;
        if (!needNextRow) {
            isRowFull = needNextRow = (rowWidth + Math.ceil(newNode.width)) > myself.limitWidth;
        }

        //记录节点的垂直对齐方式
        if (newNode) {
            const valign = myself.valignStack.length > 0 ? myself.valignStack[myself.valignStack.length - 1] : 'center';
            newNode[valignFlag] = valign;
        }
        if (!needNextRow) {
            //添加到显示
            nodes.push(newNode);
            currentHtml.addChildAtOrder(newNode, 1);
            return;
        }

        //不是第一行的添加行间距
        if (myself.htmlNodePosY > 0) {
            myself.htmlNodePosY += myself.rowSpace;
        }

        //之前无对象，做特殊判断
        if (nodes.length <= 0) {
            //此行为空的直接下移坐标
            if (!newNode) {
                if (myself.htmlEmptyRowCount > 0) {
                    myself.htmlNodePosY += currentHtml.htmlFontSize;
                }
                return;
            }
            //非字符串的，一整行都放不下，就直接放在这一行
            if (!(newNode instanceof Label)) {
                //添加到显示
                nodes.push(newNode);
                currentHtml.addChildAtOrder(newNode, 1);
                rowWidth = newNode.width;
                newNode = undefined;
            }
        }

        //对字符串做有效拆分
        if (newNode && newNode instanceof Label) {
            const leftWidth = myself.limitWidth - rowWidth;
            if (leftWidth >= newNode.fontSize / 2) {        //空出一定空间才考虑，a..z 0-9一般至少一半大小
                const oldLen = nodes.length;
                newNode = myself.cutLabel(newNode, rowWidth);
                if (nodes.length > oldLen) {
                    rowWidth += Math.ceil(nodes[nodes.length - 1].width);
                }
            }
        }

        //设置坐标
        myself.setNodesPosition(rowWidth, valignFlag);

        //判断下一换行是否必须
        if (nodes.length > 0) {
            myself.htmlEmptyRowCount = isRowFull ? 0 : 1;
        }
        else {
            myself.htmlEmptyRowCount++;
        }

        //清空节点
        nodes.length = 0;
        //进入递归
        if (newNode) {
            myself.addShowHtml(newNode);
        }
    }

    /**设置一行的节点坐标 */
    private static setNodesPosition(rowWidth: number, valignFlag: string): void {
        const myself = this;
        const rowNodes = myself.htmlRowNodes;

        //计算最大高度        
        let rowHeight = 0;
        for (let i = 0; i < rowNodes.length; i++) {
            if (rowNodes[i].height > rowHeight) {
                rowHeight = rowNodes[i].height;
            }
        }

        let y = myself.htmlNodePosY;
        const getPosY = (node: any) => {
            switch (node[valignFlag]) {
                case 'top': return y + (node.height >> 1);
                case 'bottom': return y + rowHeight - (node.height >> 1);
                default: return y + (rowHeight >> 1);
            }
        };

        let x = 0;
        const align = myself.alignStack.length > 0 ? myself.alignStack[myself.alignStack.length - 1] : 'left';
        if (align !== 'left') {
            if (myself.htmlNodeMaxWidth < myself.limitWidth) {
                myself.htmlNodeMaxWidth = myself.limitWidth;
            }
            switch (align) {
                case 'right':
                    x = myself.limitWidth - rowWidth;
                    break;
                case 'center':
                    x = (myself.limitWidth - rowWidth) >> 1;
                    break;
            }
        }
        else {
            if (myself.htmlNodeMaxWidth < rowWidth) {
                myself.htmlNodeMaxWidth = rowWidth;
            }
        }

        //排列
        for (let i = 0; i < rowNodes.length; i++) {
            const node = rowNodes[i];
            node.pos(x + (node.width >> 1), getPosY(node));
            x += Math.ceil(node.width);
        }

        y += rowHeight;
        myself.htmlNodePosY = y;
    }

    ///////////////////////////////////

    /**字号 */
    private htmlFontSize = 0;
    /**颜色 */
    private htmlColor: number;
    /**水平对齐方式 */
    private htmlAlign: string;
    /**垂直对齐方式 */
    private htmlValign: string;
    /**行间距 */
    private htmlRowSpace = 0;
    /**限制行宽 */
    private htmlLimitWidth = 0;


    /**构造函数 */
    public constructor(html?: string, color?: number, fontSize?: number, width?: number, align?: string, valign?: string, rowSpace?: number) {
        super();
        this.htmlFontSize = Math.floor(fontSize) || 26;
        this.htmlColor = color || 0xffffff;
        this.htmlLimitWidth = Math.floor(width) || Number.MAX_VALUE;
        this.htmlAlign = align || 'left';
        this.htmlValign = valign || 'center';
        this.htmlRowSpace = Math.ceil(rowSpace) || 3;
        this.anchorX = 0;
        this.anchorY = 0;
        if (html) {
            this.html = html;
        }
    }

    /**设置内容 */
    public set html(v: string) {
        this.destroyAllChildren();
        Html.parseHtml(v, this);
        ApiUtils.transformCoordinate(this, -1);
    }
}