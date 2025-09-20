
/**
 shareLabelInfo = {
    fontAtlas: null,
    
    fontSize:0,
    lineHeight:0,
    hAlign:0,
    vAlign:0,

    hash:"",
    fontFamily:"",
    fontDesc:"Arial",
    color:WHITE,
    isOutlined:false,
    out:WHITE,
    margin:0,
}
 */

import { ITimer } from "../../timer/ITimer";


/**
 * 文字工具-char缓存
 */
export abstract class LabelCharCacheBatch {
    /**更新数量 */
    private static batchLabelCount = 0;
    /**批处理的字符串 */
    private static batchLabelList: cc.Label[] = [];
    /**批次渲染产生父节点 */
    private static batchLabelParent: cc.Node = null;
    /**帧更新的字符串 */
    private static frameUpdateLabelList: cc.Label[] = [];
    /**帧更新的字符串,备份用 */
    private static renderLabelList: cc.Label[] = [];

    /**更新显示的对象 */
    private static updateRenderLabel: cc.Label = null;



    /**初始化 */
    public static init(): void {

        //TODO 描边时候有问题，先禁用
        if (2 > 1) {
            return;
        }

        const sys = (cc.Label as any)._shareAtlas;
        if (!sys) {
            ITimer.frameOnce(1, this, this.init);
            return;
        }

        //创建父节点
        if (!this.batchLabelParent) {
            const canvasNode = cc.Canvas.instance.node;
            this.batchLabelParent = new cc.Node();
            canvasNode.addChild(this.batchLabelParent);
        }

        this.initFindDirtyLabel();
        this.initLetterDefinitionBatch();
    }


    /**
     * 批处理截断
     */
    protected static initLetterDefinitionBatch(): void {
        const sys = (cc.Label as any)._shareAtlas;
        const gs: Function = sys.getLetterDefinitionForChar;        //这里只是修改这个共享的，所以没有使用 prototype

        const _data = (cc.Label as any)._canvasPool.get();
        const _context = _data.context;
        const _textUtils = (cc as any).textUtils;
        const bleed = 2;

        _context.letterSpacing = '2px';

        const ns = function (ichar: string, labelInfo: any) {
            const label = LabelCharCacheBatch.updateRenderLabel;
            const icharCode = ichar.charCodeAt(0);
            if (!label
                || label.string.length <= 1
                || !labelInfo.hash
                // || icharCode <= 0xff
                // || labelInfo.fontSize < 23
                // || labelInfo.isOutlined
            ) {
                const v = gs.call(this, ichar, labelInfo);
                return v;
            }

            const labelHash = labelInfo.hash;
            const lds = this._fontDefDictionary._letterDefinitions;
            const icharHash = icharCode + labelHash;
            let dst = lds[icharHash];
            if (dst) {
                return dst;
            }

            const text = label.string;
            const desc = labelInfo.fontDesc;
            const blank = labelInfo.margin * 2 + bleed;
            _context.font = desc;

            let newCharStr = '';

            for (let newCharIdx = 0, newCharLen = text.length; newCharIdx < newCharLen; newCharIdx++) {
                const myCreateChar = text.charAt(newCharIdx);
                const createHash = myCreateChar.charCodeAt(0) + labelHash;
                if (lds[createHash]) {
                    if (newCharIdx !== newCharLen - 1) {
                        continue;
                    }
                }
                else {
                    newCharStr += myCreateChar;
                }

                if (newCharStr.length < 32 && newCharIdx !== newCharLen - 1) {
                    continue;
                }

                //产生 + 分配
                const batchLetter = gs.call(this, newCharStr, labelInfo);
                const FontLetterDefinition = batchLetter.constructor;

                let x = 0;

                for (let i = 0, len = newCharStr.length; i < len; i++) {
                    const myNewChar = newCharStr.charAt(i);
                    const w = _textUtils.safeMeasureText(_context, myNewChar, desc) + blank;
                    const newLetter = new FontLetterDefinition();

                    newLetter.u = batchLetter.u + x;
                    newLetter.v = batchLetter.v;
                    newLetter.texture = batchLetter.texture;
                    newLetter.valid = batchLetter.valid;
                    newLetter.w = Math.round(w);
                    newLetter.h = batchLetter.h;
                    newLetter.xAdvance = newLetter.w;
                    newLetter.offsetY = batchLetter.offsetY;

                    //存储
                    const letterHash = myNewChar.charCodeAt(0) + labelHash;
                    lds[letterHash] = newLetter;
                    x += w;
                }

                //重置
                newCharStr = '';
                if (batchLetter.destroy) {
                    batchLetter.destroy();
                }
            }

            dst = lds[icharHash];
            if (!dst) {
                console.error('批次渲染可能存在bug: ch = ' + ichar);
            }
            return dst;
        };

        sys.getLetterDefinitionForChar = ns;
    }


    /**
     * 判定字符串是否需要重绘
     * @param label 
     * @returns 
     */
    private static isLabelNeedRepaint(label: cc.Label): boolean {
        if (!label
            || !label.useSystemFont
            || !(label as any)._vertsDirty
            || label.cacheMode !== cc.Label.CacheMode.CHAR
            || label.string.length === 0) {
            return false;
        }
        //我认为可以判定，但是底层引擎没有的。。。
        /*
        if (!label.enabled
            || ){
                return false;
        }
        */

        return true;
    }


    /**
     * 收集需要重绘的
     */
    protected static initFindDirtyLabel(): void {
        const batchList = this.batchLabelList;
        const updateList = this.frameUpdateLabelList;
        const sysFunc = (cc.Label.prototype as any).setVertsDirty;
        const newFunc = function () {
            sysFunc.call(this);

            if (!LabelCharCacheBatch.isLabelNeedRepaint(this)) {
                return;
            }

            if (batchList.indexOf(this) >= 0
                || updateList.indexOf(this) >= 0) {
                return;
            }

            LabelCharCacheBatch.initAssemblerGetText(this);
            updateList.push(this);
        };

        (cc.Label.prototype as any).setVertsDirty = newFunc;
    }


    /**
     * 获取指定Assembler
     * @param label 
     */
    private static initAssemblerGetText(label: cc.Label): void {
        const assembler = (label as any)._assembler;
        if (!assembler
            || !assembler.constructor
            || !assembler.constructor.prototype) {
            return;
        }

        const prototype = assembler.constructor.prototype;
        const updateRenderData = prototype.updateRenderData;
        if (!updateRenderData || updateRenderData.mytx1986) {       //mytx1986 标记转译
            return;
        }

        const self = LabelCharCacheBatch;
        const renderList = this.renderLabelList;

        const ns = function (comp: any) {
            if (renderList.indexOf(comp) === -1) {
                updateRenderData.call(this, comp);
                return;
            }
            if (self.updateRenderLabel === comp) {
                return;
            }
            self.updateRenderLabel = comp;
            updateRenderData.call(this, comp);
            self.updateRenderLabel = null;
        };

        prototype.updateRenderData = ns;
        updateRenderData.mytx1986 = true;
        ns.mytx1986 = true;
    }


    /**
     * 查找需要统计的字符串
     * @param node 
     * @param list 
     * @param parent 
     * @returns 
     */
    protected static findCharCacheLabelInHierarchy(node: cc.Node, list: cc.Label[], parent: cc.Node): void {
        if (!node
            || !node.activeInHierarchy
            || node.parent === parent) {
            return;
        }

        const label = node.getComponent(cc.Label);
        if (this.isLabelNeedRepaint(label)) {
            list.push(label);
        }

        //递归
        const chs = node.children;
        for (let i = 0, len = chs.length; i < len; i++) {
            this.findCharCacheLabelInHierarchy(chs[i], list, parent);
        }
    }


    /**
     * 批处理新增字符
     */
    public static resetBatchLabel(): void {
        const batchList = this.batchLabelList;
        const updateList = this.frameUpdateLabelList;
        const labelLen = updateList.length;
        let newStyleCount = 0;

        if (labelLen > 0) {
            const cacheMode = cc.Label.CacheMode.CHAR;
            const parent: cc.Node = this.batchLabelParent;

            //清空原始
            for (let i = batchList.length - 1; i >= 0; i--) {
                batchList[i].string = '';
            }

            for (let labelIdx = 0; labelIdx < labelLen; labelIdx++) {
                const label = updateList[labelIdx];
                if (!this.isLabelNeedRepaint(label)) {
                    continue;
                }

                //开始
                const color = label.node.color;
                const fontSize = label.fontSize;
                let outline = label.getComponent(cc.LabelOutline);
                if (outline && !outline.enabled) {
                    outline = null;
                }

                //找一样的label
                let generateLabel: cc.Label = null;

                for (let i = 0; i < newStyleCount; i++) {
                    const bl = batchList[i];

                    //颜色大小不一致
                    if (bl.fontSize !== fontSize
                        || !color.equals(bl.node.color)) {
                        continue;
                    }

                    //描边不一样
                    let blOutline = bl.getComponent(cc.LabelOutline);
                    if (blOutline && !blOutline.enabled) {
                        blOutline = null;
                    }
                    if ((!outline && blOutline) || (outline && !blOutline)) {
                        continue;
                    }
                    if (outline && (outline.width !== blOutline.width || !outline.color.equals(blOutline.color))) {
                        continue;
                    }

                    generateLabel = bl;
                    if (outline) {
                        blOutline.enabled = true;
                    }
                    break;
                }

                //找不到就创建新的
                if (!generateLabel) {
                    if (newStyleCount >= batchList.length) {
                        const nn = new cc.Node();
                        parent.addChild(nn);
                        nn.zIndex = 1 + newStyleCount;
                        nn.anchorX = 0;
                        nn.anchorY = 0;
                        nn.x = 0;
                        nn.y = 0;
                        nn.width = 1280;

                        generateLabel = nn.addComponent(cc.Label);
                        generateLabel.cacheMode = cacheMode;
                        generateLabel.enableWrapText = true;
                        batchList.push(generateLabel);
                    }
                    else {
                        generateLabel = batchList[newStyleCount];
                    }

                    //设置
                    generateLabel.fontSize = fontSize;
                    generateLabel.node.color = color;
                    if (outline) {
                        const ol = generateLabel.getComponent(cc.LabelOutline) || generateLabel.addComponent(cc.LabelOutline);
                        ol.width = outline.width;
                        ol.color = outline.color;
                        ol.enabled = true;
                    }
                    else {
                        const ol = generateLabel.getComponent(cc.LabelOutline);
                        if (ol) {
                            ol.enabled = false;
                        }
                    }
                    newStyleCount++;
                }

                //添加进显示
                {
                    const src = label.string;
                    for (let i = src.length - 1; i >= 0; i--) {
                        const ch = src.charAt(i);
                        if (generateLabel.string.indexOf(ch) === -1) {
                            generateLabel.string += ch;
                        }
                    }
                }
            }
        }

        //清空原始
        {
            for (let i = batchList.length - 1; i >= newStyleCount; i--) {
                batchList[i].node.active = false;
            }
            this.batchLabelCount = newStyleCount;
        }

        //复制
        {
            const rl = this.renderLabelList;
            rl.length = 0;
            for (let i = 0, len = updateList.length; i < len; i++) {
                rl.push(updateList[i]);
            }
            updateList.length = 0;
            this.updateRenderLabel = null;
        }
    }
}