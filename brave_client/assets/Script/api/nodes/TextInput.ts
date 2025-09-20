import { E_AsyncEvent } from '../../game/E_AsyncEvent';
import { IAsync } from '../event/IAsync';
import { ITimer } from '../timer/ITimer';
import { ApiUtils } from '../utils/ApiUtils';
import { Image9 } from './Image9';
import { Label } from './label/Label';
import { MyNode } from './MyNode';
import TextInputListener from './TextInputListener';


/**输入框 */
export class TextInput extends MyNode {
    /**跳过敏感字检测 */
    protected noCheckSensitiveWord = false;
    /**输入控件节点 */
    protected sysInputNode: MyNode;

    /**
     * 输入框
     * @param bgUrl 背景九宫格
     * @param width 宽度
     * @param height 高度
     * @param dx 可输入偏移
     * @param dy 可输入偏移
     * @param wordWrap 换行
     * @param noCheckSensitiveWord 不检测敏感字
     */
    public constructor(bgUrl: string, width: number, height: number, dx = 8, dy = 3, wordWrap = false, noCheckSensitiveWord = false) {
        super();
        this.width = width;
        this.height = height;
        this.noCheckSensitiveWord = noCheckSensitiveWord;

        //缩进装箱
        const sysNode = this.sysInputNode = new MyNode();
        this.addChildAtOrder(sysNode, 1);

        //系统输入组件
        const sysInput = sysNode.addComponent(cc.EditBox);
        sysInput.maxLength = 68;
        sysInput.inputFlag = cc.EditBox.InputFlag.DEFAULT;
        sysInput.inputMode = wordWrap ? cc.EditBox.InputMode.ANY : cc.EditBox.InputMode.SINGLE_LINE;
        sysInput.returnType = cc.EditBox.KeyboardReturnType.DEFAULT;
        sysInput.tabIndex = 0;

        //背景
        const bg = new Image9(bgUrl, width, height);
        sysInput.background = bg.getComponent(cc.Sprite);
        this.addChildAtOrder(bg, 1);

        //输入
        const textLabel = new Label();
        {
            textLabel.active = false;
            this.addChildAtOrder(textLabel, 2);
            const ccl = sysInput.textLabel = textLabel.getComponent(cc.Label);
            ccl.horizontalAlign = cc.Label.HorizontalAlign.LEFT;
            ccl.verticalAlign = cc.Label.VerticalAlign.CENTER;
        }

        //提示
        const placeholderLabel = new Label();
        {
            placeholderLabel.color = ApiUtils.rgba(0xcccccc);
            this.addChildAtOrder(placeholderLabel, 3);
            const ccl = sysInput.placeholderLabel = placeholderLabel.getComponent(cc.Label);
            ccl.horizontalAlign = cc.Label.HorizontalAlign.LEFT;
            ccl.verticalAlign = cc.Label.VerticalAlign.CENTER;
        }


        //cc.EditBox会把ANCHORX设置成0，1，这边需要做适配
        {
            const onSizeUpdate = () => {
                const w = this.width;
                const h = this.height;
                bg.width = w;
                bg.height = h;
                sysNode.width = w - dx * 2;
                sysNode.height = h - dy * 2;
                textLabel.x = placeholderLabel.x = -w / 2 + dx;
                textLabel.y = placeholderLabel.y = h / 2;

                textLabel.width = placeholderLabel.width = sysNode.width;
                textLabel.height = placeholderLabel.height = sysNode.height;
                textLabel.sysLabel.lineHeight = sysNode.height;
                placeholderLabel.sysLabel.lineHeight = sysNode.height;
            };
            onSizeUpdate();
            this.on(cc.Node.EventType.SIZE_CHANGED, () => {
                ITimer.callLater(this, onSizeUpdate);
            }, this);
        }

        //输入监听，敏感字过滤
        this.addComponent(TextInputListener);
    }

    /**系统输入 */
    public get sysInput() {
        return this.sysInputNode.getComponent(cc.EditBox);
    }

    /**敏感字检测 */
    public get checkSensitiveWord() {
        return this.noCheckSensitiveWord === false;
    }

    /**
     * 获取提示语标签
     */
    public getPlaceHolderLabel(justCCLabel = true): Label | cc.Label {
        if (justCCLabel) {
            return this.sysInput.placeholderLabel;
        }
        else {
            return this.sysInput.placeholderLabel.node as Label;
        }
    }

    /**
     * 设置提示语
     * @param text 
     * @param node 
     */
    public setPlaceHolderText(text: string): this {
        this.sysInput.placeholder = text;
        return this;
    }

    /**
     * 获取输入内容标签
     */
    public getTextLabel(justCCLabel = true): Label | cc.Label {
        if (justCCLabel) {
            return this.sysInput.textLabel;
        }
        else {
            return this.sysInput.textLabel.node as Label;
        }
    }

    /**
     * 设置输入内容
     * @param text 
     * @param node 
     */
    public setText(text: string): this {
        if (this.sysInput.string !== text) {
            this.sysInput.string = text;
            this.sysInput.textLabel.string = text;
            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.EditBoxTextChange), this, text);
        }
        return this;
    }

    /**
     * 获取输入内容
     */
    public getText(): string {
        return this.sysInput.string;
    }

    /**
     * 设置输入格式
     * @param flag 
     */
    public setInputFlag(flag: cc.EditBox.InputFlag): TextInput {
        this.sysInput.inputFlag = flag;
        return this;
    }

    /**
    * 设置输入模式
    * @param flag 
    */
    public setInputMode(mode: cc.EditBox.InputMode): TextInput {
        this.sysInput.inputMode = mode;
        return this;
    }
}