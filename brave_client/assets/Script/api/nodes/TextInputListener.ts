import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { IAsync } from "../event/IAsync";
import { ApiUtils } from "../utils/ApiUtils";
import { SensitiveWord } from "../utils/SensitiveWord";
import { TextInput } from "./TextInput";


const { ccclass } = cc._decorator;

/**游戏入口 */
@ccclass
export default class TextInputListener extends cc.Component {

    /**输入开始 */
    editingDidBegan(editBox: cc.EditBox): void {

    }

    /**输入结束 */
    editingDidEnded(editBox: cc.EditBox): void {
        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.EditBoxTextChange), this.node, editBox.string);
    }

    /**输入改变 */
    textChanged(text: string): void {
        const input = this.node as TextInput;
        if (ApiUtils.CheckSensitiveWord && input.checkSensitiveWord) {
            const newText = SensitiveWord.filterText(text);
            if (newText !== text) {
                input.setText(newText);
            }
        }
    }

    start(): void {
        const target = this.node;
        const sysInput = (target as TextInput).sysInput;
        const component = (TextInputListener as any).name;

        {
            const handler = new cc.Component.EventHandler();
            handler.target = target;
            handler.component = component;
            handler.handler = 'editingDidBegan';
            sysInput.editingDidBegan.push(handler);
        }

        {
            const handler = new cc.Component.EventHandler();
            handler.target = target;
            handler.component = component;
            handler.handler = 'editingDidEnded';
            sysInput.editingDidEnded.push(handler);
        }

        {
            const handler = new cc.Component.EventHandler();
            handler.target = target;
            handler.component = component;
            handler.handler = 'textChanged';
            sysInput.textChanged.push(handler);
        }
    }
}