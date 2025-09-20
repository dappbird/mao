import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { BattleRecordItem } from './BattleRecordItem';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**单帧战报属性枚举*/
export const enum E_BattleRecordFrame {
	/**内容*/
	ITEM = 0,
	/**枚举数量*/
	EnumCount = 1
}


/**单帧战报*/
export class BattleRecordFrame {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_BATTLE_RECORD_FRAME_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_BATTLE_RECORD_FRAME_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: BattleRecordFrame[] = [];

	/**创建入口*/
	public static create(json?: string): BattleRecordFrame {
		const c = this.POOL.pop() || new BattleRecordFrame();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**内容*/
	protected _item: HashMap<number, BattleRecordItem> = null;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (BattleRecordFrame.POOL.indexOf(this) === -1) {
			BattleRecordFrame.POOL.push(this);
		}
	}

	/**设置内容*/
	public putItem(k: number, v: BattleRecordItem): BattleRecordItem {
		const ov = this._item.put(k, v);
		return ov;
	}


	/**获取内容*/
	public getItem(k: number) {
		return this._item.get(k);
	}


	/**删除内容*/
	public removeItem(k: number, autoDestroy = false): BattleRecordItem {
		const ov = this._item.remove(k);
		if (autoDestroy && ov) {
			ov.destroy();
		}
		return ov;
	}


	/**获取内容映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getItemKeys(): number[] {
		return this._item.getKeys();
	}


	/**获取内容映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getItemValues(): BattleRecordItem[] {
		return this._item.getValues();
	}


	/**清空内容映射表*/
	public clearItemMap(autoDestroy = false): void {
		const ks = this._item.getKeys();
		for (let i = ks.length - 1; i >= 0; i--) {
			this.removeItem(ks[i], autoDestroy);
		}
	}



	/**通过枚举获取值*/
	public getV(k: E_BattleRecordFrame): any {
		switch (k) {
			case E_BattleRecordFrame.ITEM: return this._item;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_BattleRecordFrame, v: any): void {
		switch (k) {
			case E_BattleRecordFrame.ITEM: this._item = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//内容
		if (this._item) {
			const list = this._item.getValues();
			for (let i = 0, len = list.length; i < len; i++) {
				list[i].destroy();
			}
			this._item.clear();
		}
		else {
			this._item = new HashMap<number, BattleRecordItem>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._item.size() > 0) {
			const ks = this._item.getKeys();
			const vs = this._item.getValues();
			const list: string[] = [];
			for (let i = 0, len = vs.length; i < len; i++) {
				list[i] = vs[i].stringify(false);
			}
			json.item = [ks, list];
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.item) {
			const ks: number[] = json.item[0] || (json.item.getKeys ? json.item.getKeys() : null);	//对象可能是json或者结构体
			const vs: string[] = json.item[1] || (json.item.getValues ? json.item.getValues() : null);
			if (ks && vs && ks.length === vs.length) {
				for (let i = 0, len = vs.length; i < len; i++) {
					this._item.put(ks[i], BattleRecordItem.create(vs[i]));
				}
			}
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		//内容
		{
			const ks = this._item.getKeys();
			const vs = this._item.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				vs[i].toBytes(byte);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		//内容
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = BattleRecordItem.create();
				v.fromBytes(byte);
				this._item.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): BattleRecordFrame {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = BattleRecordFrame.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = BattleRecordFrame.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];

			//内容
			if (idx === E_BattleRecordFrame.ITEM) {
				const k: number = us[i + 1];
				const ctrl: number = us[i + 2];
				if (ctrl === 0) {
					const oldv = this.removeItem(k);
					if (oldv) {
						oldv.destroy()
					}
				}
				else if (ctrl === 1) {
					const newv = BattleRecordItem.create(us[i + 3]);
					const oldv = this.putItem(k, newv);
					if (oldv) {
						oldv.destroy()
					}
				}
				else {
					const curv = this.getItem(k);
					if (curv) {
						curv.processUpdate(us[i + 3]);
					}
					else {
						console.error('BattleRecordFrame BattleRecordItem is not exist when update! k = ' + k);
					}
				}
				IAsync.dispatch(eventID, idx, k, ctrl);
				i += ctrl === 0 ? 3 : 4;
				continue;
			}

			console.error('[Struct Data] can not find enum in BattleRecordFrame with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: BattleRecordFrame): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		//内容
		{
			const idx = E_BattleRecordFrame.ITEM;
			const ks1 = this._item.getKeys();
			const ks2 = other._item.getKeys();
			const rs = MathUtils.intersectSortedArray(ks1, ks2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getItem(k);
					const oldv = other.getItem(k);
					const ui = newv.getCompareInfo(oldv);
					if (ui && ui.length > 0) {
						updates.push(idx, k, 2, ui);
					}
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getItem(k);
					updates.push(idx, k, 1, newv.stringify(false));
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(BattleRecordFrame.TOTAL_EVENT_ID, this.getV(0));
	}

}
