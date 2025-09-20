import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**训练属性枚举*/
export const enum E_TrainSnapshot {
	/**共鸣等级*/
	RESONATE = 0,
	/**训练等级*/
	LEVEL = 1,
	/**枚举数量*/
	EnumCount = 2
}


/**训练*/
export class TrainSnapshot {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_TRAIN_SNAPSHOT_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_TRAIN_SNAPSHOT_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: TrainSnapshot[] = [];

	/**创建入口*/
	public static create(json?: string): TrainSnapshot {
		const c = this.POOL.pop() || new TrainSnapshot();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**共鸣等级 (uint16)*/
	protected _resonate: number;
	/**训练等级 (uint8, uint16)*/
	protected _level: HashMap<number, number> = null;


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
		if (TrainSnapshot.POOL.indexOf(this) === -1) {
			TrainSnapshot.POOL.push(this);
		}
	}

	/**共鸣等级*/
	public get resonate() {
		return this._resonate;
	}


	/**共鸣等级*/
	public set resonate(v: number) {
		this._resonate = v;
	}


	/**设置训练等级*/
	public putLevel(k: number, v: number): number {
		const ov = this._level.put(k, v);
		return ov || 0;
	}


	/**获取训练等级*/
	public getLevel(k: number) {
		return this._level.get(k) || 0;
	}


	/**删除训练等级*/
	public removeLevel(k: number): number {
		const ov = this._level.remove(k);
		return ov || 0;
	}


	/**获取训练等级映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getLevelKeys(): number[] {
		return this._level.getKeys();
	}


	/**获取训练等级映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getLevelValues(): number[] {
		return this._level.getValues();
	}


	/**清空训练等级映射表*/
	public clearLevelMap(): void {
		this._level.clear();
	}



	/**通过枚举获取值*/
	public getV(k: E_TrainSnapshot): any {
		switch (k) {
			case E_TrainSnapshot.RESONATE: return this._resonate;
			case E_TrainSnapshot.LEVEL: return this._level;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_TrainSnapshot, v: any): void {
		switch (k) {
			case E_TrainSnapshot.RESONATE: this._resonate = v; break;
			case E_TrainSnapshot.LEVEL: this._level = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//共鸣等级
		this._resonate = 0;
		//训练等级
		if (this._level) {
			this._level.clear();
		}
		else {
			this._level = new HashMap<number, number>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._resonate) {
			json.resonate = this._resonate;
		}
		if (this._level.size() > 0) {
			const ks = this._level.getKeys();
			const vs = this._level.getValues();
			json.level = [ks, vs];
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
		if (json.resonate) {
			this._resonate = json.resonate;
		}
		if (json.level) {
			const ks: number[] = json.level[0];
			const vs: number[] = json.level[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._level.setKeyAndValueList(ks, vs);
			}
			else if (json.level.getKeys && json.level.getValues) {	//结构体
				const ks2 = json.level.getKeys();
				const vs2 = json.level.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._level.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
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
		byte.writeUint16(this._resonate);
		//训练等级
		{
			const ks = this._level.getKeys();
			const vs = this._level.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint8(ks[i]);
				byte.writeUint16(vs[i]);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._resonate = byte.readUint16();
		//训练等级
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint8();
				const v = byte.readUint16();
				this._level.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): TrainSnapshot {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = TrainSnapshot.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = TrainSnapshot.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//共鸣等级
			if (idx === E_TrainSnapshot.RESONATE) {
				const oldv = this._resonate;
				this._resonate = us[i + 1];
				IAsync.dispatch(eventID, idx, this._resonate, oldv);
				i += 2;
				continue;
			}

			//训练等级
			if (idx === E_TrainSnapshot.LEVEL) {
				const k: number = us[i + 1];
				const newv :number = us[i + 2];
				const oldv = this.putLevel(k, newv);
				IAsync.dispatch(eventID, idx, k, newv, oldv);
				i += 3;
				continue;
			}

			console.error('[Struct Data] can not find enum in TrainSnapshot with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: TrainSnapshot): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._resonate !== other._resonate) {
			updates.push(E_TrainSnapshot.RESONATE, this._resonate);
		}

		//训练等级
		{
			const idx = E_TrainSnapshot.LEVEL;
			const ks1 = this._level.getKeys();
			const ks2 = other._level.getKeys();
			const vs1 = this._level.getValues();
			const vs2 = other._level.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getLevel(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getLevel(k);
					updates.push(idx, k, newv);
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
		IAsync.dispatch(TrainSnapshot.TOTAL_EVENT_ID, this.getV(0));
	}

}
