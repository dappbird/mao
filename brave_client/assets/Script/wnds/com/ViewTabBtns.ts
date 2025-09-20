import { IAsync } from "../../api/event/IAsync";
import { MathUtils } from "../../api/math/MathUtils";

const { ccclass, property } = cc._decorator;

@ccclass
export default class ViewTabBtns extends cc.Component {

    @property
    public eventName: string = '';

    @property
    public defSel: number = -1;

    /**当前选中 */
    public selectedIndex = 0;

    protected onLoad(): void {
        this.resetEventName();
    }


    /**重置名称 */
    public resetEventName(): void {
        if (!this.eventName || this.eventName === '') {
            this.eventName = 'ViewTabBtns~~_' + this.node.uuid;
        }
    }

    start() {
        //监听选中
        const chs = this.node.children;
        IAsync.on(this.eventName, this.node, (idx: number) => {
            this.setSelected(idx);
        });

        if (this.defSel < 0) {
            this.setSelected(0);
        }
        else {
            this.setSelected(MathUtils.clamp(this.defSel, 0, this.node.childrenCount - 1));
        }
    }

    /**
     * 设置选中标签
     * @param idx 
     */
    public setSelected(idx: number): void {
        this.selectedIndex = idx;
        const chs = this.node.children;
        for (let i = 0, len = chs.length; i < len; i++) {
            const cs = chs[i].children;
            cs[0].active = i === idx;
            cs[1].active = !cs[0].active;
        }
    }
}
