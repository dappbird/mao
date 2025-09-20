import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { BattleRecordFrame } from './BattleRecordFrame';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**战报属性枚举*/
export const enum E_BattleRecords {
	/**帧集*/
	FRAME = 0,
	/**枚举数量*/
	EnumCount = 1
}


/**战报*/
export class BattleRecords {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_BATTLE_RECORDS_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_BATTLE_RECORDS_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: BattleRecords[] = [];

	/**创建入口*/
	public static create(json?: string): BattleRecords {
		const c = this.POOL.pop() || new BattleRecords();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**帧集*/
	protected _frame: HashMap<number, BattleRecordFrame> = null;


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
		if (BattleRecords.POOL.indexOf(this) === -1) {
			BattleRecords.POOL.push(this);
		}
	}

	/**设置帧集*/
	public putFrame(k: number, v: BattleRecordFrame): BattleRecordFrame {
		const ov = this._frame.put(k, v);
		return ov;
	}


	/**获取帧集*/
	public getFrame(k: number) {
		return this._frame.get(k);
	}


	/**删除帧集*/
	public removeFrame(k: number, autoDestroy = false): BattleRecordFrame {
		const ov = this._frame.remove(k);
		if (autoDestroy && ov) {
			ov.destroy();
		}
		return ov;
	}


	/**获取帧集映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getFrameKeys(): number[] {
		return this._frame.getKeys();
	}


	/**获取帧集映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getFrameValues(): BattleRecordFrame[] {
		return this._frame.getValues();
	}


	/**清空帧集映射表*/
	public clearFrameMap(autoDestroy = false): void {
		const ks = this._frame.getKeys();
		for (let i = ks.length - 1; i >= 0; i--) {
			this.removeFrame(ks[i], autoDestroy);
		}
	}



	/**通过枚举获取值*/
	public getV(k: E_BattleRecords): any {
		switch (k) {
			case E_BattleRecords.FRAME: return this._frame;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_BattleRecords, v: any): void {
		switch (k) {
			case E_BattleRecords.FRAME: this._frame = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//帧集
		if (this._frame) {
			const list = this._frame.getValues();
			for (let i = 0, len = list.length; i < len; i++) {
				list[i].destroy();
			}
			this._frame.clear();
		}
		else {
			this._frame = new HashMap<number, BattleRecordFrame>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._frame.size() > 0) {
			const ks = this._frame.getKeys();
			const vs = this._frame.getValues();
			const list: string[] = [];
			for (let i = 0, len = vs.length; i < len; i++) {
				list[i] = vs[i].stringify(false);
			}
			json.frame = [ks, list];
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
		if (json.frame) {
			const ks: number[] = json.frame[0] || (json.frame.getKeys ? json.frame.getKeys() : null);	//对象可能是json或者结构体
			const vs: string[] = json.frame[1] || (json.frame.getValues ? json.frame.getValues() : null);
			if (ks && vs && ks.length === vs.length) {
				for (let i = 0, len = vs.length; i < len; i++) {
					this._frame.put(ks[i], BattleRecordFrame.create(vs[i]));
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
		//帧集
		{
			const ks = this._frame.getKeys();
			const vs = this._frame.getValues();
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
		//帧集
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = BattleRecordFrame.create();
				v.fromBytes(byte);
				this._frame.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): BattleRecords {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = BattleRecords.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = BattleRecords.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];

			//帧集
			if (idx === E_BattleRecords.FRAME) {
				const k: number = us[i + 1];
				const ctrl: number = us[i + 2];
				if (ctrl === 0) {
					const oldv = this.removeFrame(k);
					if (oldv) {
						oldv.destroy()
					}
				}
				else if (ctrl === 1) {
					const newv = BattleRecordFrame.create(us[i + 3]);
					const oldv = this.putFrame(k, newv);
					if (oldv) {
						oldv.destroy()
					}
				}
				else {
					const curv = this.getFrame(k);
					if (curv) {
						curv.processUpdate(us[i + 3]);
					}
					else {
						console.error('BattleRecords BattleRecordFrame is not exist when update! k = ' + k);
					}
				}
				IAsync.dispatch(eventID, idx, k, ctrl);
				i += ctrl === 0 ? 3 : 4;
				continue;
			}

			console.error('[Struct Data] can not find enum in BattleRecords with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: BattleRecords): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		//帧集
		{
			const idx = E_BattleRecords.FRAME;
			const ks1 = this._frame.getKeys();
			const ks2 = other._frame.getKeys();
			const rs = MathUtils.intersectSortedArray(ks1, ks2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getFrame(k);
					const oldv = other.getFrame(k);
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
					const newv = this.getFrame(k);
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
		IAsync.dispatch(BattleRecords.TOTAL_EVENT_ID, this.getV(0));
	}

}
