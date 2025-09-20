import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import ViewTabBtns from "./ViewTabBtns";

const { ccclass, property } = cc._decorator;

@ccclass
export default class ViewTabBtnEle extends cc.Component {

    @property
    text: string = '';


    start() {
        const chs = this.node.children;
        if (this.text.length > 0){
            chs[0].children[0].getComponent(cc.Label).string = this.text;
            chs[1].children[0].getComponent(cc.Label).string = this.text;
        }
        
        //默认广播
        Button.addDefaultListener(this.node.children[1], () => {
            const vtb = this.node.parent.getComponent(ViewTabBtns);
            const idx = vtb.node.children.indexOf(this.node);
            IAsync.dispatch(vtb.eventName, idx, this.node);
        }, cc.Button.Transition.COLOR);
    }
}
