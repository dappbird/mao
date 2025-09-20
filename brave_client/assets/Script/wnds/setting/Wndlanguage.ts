
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { CDSettingsMultil } from "../../data/excel/CDSettingsMultil";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";



export default class Wndlanguage extends PrefabUIWnd {

    private defaultName = '简体中文'; //默认选择的语言
    private curChooseName = '';      //当前选择的语言
    content: cc.Node;

    public init(): void {
        this.loadUIPrefab('settings/yuyan');
    }

    protected initPrefabUI(node: cc.Node) {
        NodeUtils.touchNodesOutside([node], this);
        this.setInfo(node);
    }

    private setInfo(node: cc.Node) {
        this.content = NodeUtils.getChildByName(node, 'content');
        this.setItemList();
        this.clickSureBtn();
    }

    //点击确认切换语言按钮
    private clickSureBtn() {
        const sureBtn = NodeUtils.getChildByName(this.prefabUINode, 'button_b');
        Button.addDefaultListener(sureBtn, () => {
            if (this.curChooseName == this.defaultName) {
                SuspendTip.add('当前已是' + this.curChooseName + ',无需修改');
                this.close();
                return;
            }
            switch (this.defaultName) {
                case '简体中文':
                    SuspendTip.add('切换' + this.curChooseName + '成功');
                    break
                case '繁体中文':
                    SuspendTip.add('切换' + this.curChooseName + '成功');
                    break
                case '英语':
                    SuspendTip.add('切换' + this.curChooseName + '成功');
                    break;
                case '日本语':
                    SuspendTip.add('切换' + this.curChooseName + '成功');
                    break
            }
            this.close();

        })
    }

    //设置语言列表信息
    private setItemList() {
        const item = NodeUtils.getChildByName(this.prefabUINode, 'languageItem');
        let languageArr = ['简体中文', '繁体中文', '英语', '日本语'];
        let data = CDSettingsMultil.datas; //
        for (let i = 0; i < Object.keys(data).length; ++i) {
            let Item = cc.instantiate(item);
            const label = Item.getChildByName('lb').getComponent(cc.Label);
            label.string = languageArr[i];
            Item.active = true;

            //点击item
            Button.addDefaultListener(Item, (btn) => {
                const label = btn.currentTarget.getChildByName('lb').getComponent(cc.Label);
                let name = label.string;
                this.curChooseName = name;
                this.cancleHighLight();
                btn.currentTarget.getChildByName('light').active = true;
            })
            //默认高亮设置
            if (this.defaultName == label.string) {
                Item.getChildByName('light').active = true;
            }
            this.content.addChild(Item);
        }
    }

    //移除点击高亮
    private cancleHighLight() {
        let child = this.content.children;
        for (let i = 0; i < child.length; ++i) {
            const lightNode = child[i].getChildByName('light');
            if (lightNode.active == true) {
                lightNode.active = false;
            }
        }
    }

}
