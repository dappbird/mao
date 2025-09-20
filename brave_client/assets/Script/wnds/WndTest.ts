import { Wnd } from "../api/nodes/wnd/Wnd";
import { ITimer } from "../api/timer/ITimer";


/**测试界面 */
export class WndTest extends Wnd {

    protected constructor() {
        super();
        //    this.fullScreen = true;
    }

    public init() {

        const node = new cc.Node();
        node.zIndex = 1;
        this.addChild(node);

        const label = node.addComponent(cc.Label);
        label.fontSize = 32;
        label.cacheMode = cc.Label.CacheMode.CHAR;

        //试一下描边
        const outline = node.addComponent(cc.LabelOutline);
        outline.width = 3;

        const frameNum = 3;
        let count = 0;
        ITimer.frameLoop(10, node, () => {
            let strv = '';
            for (let i = 0; i < frameNum; i++) {
                strv += String.fromCharCode(count * frameNum + i + 0x4e00);
            }
            label.string = strv;
            outline.color = cc.color(count % 255, count % 128, count % 64);
            count++;
        });

    }
}
