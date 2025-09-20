
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "./PrefabUIWnd";



/**通用-提示框*/
export class WndRuleTips extends PrefabUIWnd {

    //初始化
    public init(content: string,): void {
        this.loadUIPrefab('ui/com/ruleTips', (node: cc.Node) => {
            const tl = NodeUtils.getChildByName(node, 'title').getComponent(cc.Label);
            tl.string = LanguageUtils.getV(700000); 

            const rt = NodeUtils.getChildByName(node, 'contentLb').getComponent(cc.RichText);
            //rt.maxWidth = node.width - 50;
            content = content.replace(/\\n/g, '\n');
            rt.string = content;
            NodeUtils.touchNodesOutside([node], this);

        });
    }
}