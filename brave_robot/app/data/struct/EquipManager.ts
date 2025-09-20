import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { Equip } from './Equip';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**装备管理属性枚举*/
export const enum E_EquipManager {
	/**穿戴装备id( k-部位, v-装备id)*/
	WEAR = 0,
	/**已有装备*/
	EQUIP = 1,
	/**排序好的装备id*/
	SORTED_EQUIP_ID = 2,
	/**枚举数量*/
	EnumCount = 3
}


/**装备管理*/
export class EquipManager {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_EQUIP_MANAGER_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_EQUIP_MANAGER_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: EquipManager[] = [];

	/**创建入口*/
	public static create(json?: string): EquipManager {
		const c = this.POOL.pop() || new EquipManager();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**穿戴装备id( k-部位, v-装备id) (uint8, uint32)*/
	protected _wear: HashMap<number, number> = null;
	/**已有装备*/
	protected _equip: HashMap<number, Equip> = null;
	/**排序好的装备id (uint32)*/
	protected _sortedEquipId: number;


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
		if (EquipManager.POOL.indexOf(this) === -1) {
			EquipManager.POOL.push(this);
		}
	}

	/**设置穿戴装备id( k-部位, v-装备id)*/
	public putWear(k: number, v: number): number {
		const ov = this._wear.put(k, v);
		return ov || 0;
	}


	/**获取穿戴装备id( k-部位, v-装备id)*/
	public getWear(k: number) {
		return this._wear.get(k) || 0;
	}


	/**删除穿戴装备id( k-部位, v-装备id)*/
	public removeWear(k: number): number {
		const ov = this._wear.remove(k);
		return ov || 0;
	}


	/**获取穿戴装备id( k-部位, v-装备id)映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getWearKeys(): number[] {
		return this._wear.getKeys();
	}


	/**获取穿戴装备id( k-部位, v-装备id)映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getWearValues(): number[] {
		return this._wear.getValues();
	}


	/**清空穿戴装备id( k-部位, v-装备id)映射表*/
	public clearWearMap(): void {
		this._wear.clear();
	}


	/**设置已有装备*/
	public putEquip(k: number, v: Equip): Equip {
		const ov = this._equip.put(k, v);
		return ov;
	}


	/**获取已有装备*/
	public getEquip(k: number) {
		return this._equip.get(k);
	}


	/**删除已有装备*/
	public removeEquip(k: number, autoDestroy = false): Equip {
		const ov = this._equip.remove(k);
		if (autoDestroy && ov) {
			ov.destroy();
		}
		return ov;
	}


	/**获取已有装备映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getEquipKeys(): number[] {
		return this._equip.getKeys();
	}


	/**获取已有装备映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getEquipValues(): Equip[] {
		return this._equip.getValues();
	}


	/**清空已有装备映射表*/
	public clearEquipMap(autoDestroy = false): void {
		const ks = this._equip.getKeys();
		for (let i = ks.length - 1; i >= 0; i--) {
			this.removeEquip(ks[i], autoDestroy);
		}
	}


	/**排序好的装备id*/
	public get sortedEquipId() {
		return this._sortedEquipId;
	}


	/**排序好的装备id*/
	public set sortedEquipId(v: number) {
		this._sortedEquipId = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_EquipManager): any {
		switch (k) {
			case E_EquipManager.WEAR: return this._wear;
			case E_EquipManager.EQUIP: return this._equip;
			case E_EquipManager.SORTED_EQUIP_ID: return this._sortedEquipId;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_EquipManager, v: any): void {
		switch (k) {
			case E_EquipManager.WEAR: this._wear = v; break;
			case E_EquipManager.EQUIP: this._equip = v; break;
			case E_EquipManager.SORTED_EQUIP_ID: this._sortedEquipId = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//穿戴装备id( k-部位, v-装备id)
		if (this._wear) {
			this._wear.clear();
		}
		else {
			this._wear = new HashMap<number, number>();
		}
		//已有装备
		if (this._equip) {
			const list = this._equip.getValues();
			for (let i = 0, len = list.length; i < len; i++) {
				list[i].destroy();
			}
			this._equip.clear();
		}
		else {
			this._equip = new HashMap<number, Equip>();
		}
		//排序好的装备id
		this._sortedEquipId = 0;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._wear.size() > 0) {
			const ks = this._wear.getKeys();
			const vs = this._wear.getValues();
			json.wear = [ks, vs];
		}
		if (this._equip.size() > 0) {
			const ks = this._equip.getKeys();
			const vs = this._equip.getValues();
			const list: string[] = [];
			for (let i = 0, len = vs.length; i < len; i++) {
				list[i] = vs[i].stringify(false);
			}
			json.equip = [ks, list];
		}
		if (this._sortedEquipId) {
			json.sortedEquipId = this._sortedEquipId;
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
		if (json.wear) {
			const ks: number[] = json.wear[0];
			const vs: number[] = json.wear[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._wear.setKeyAndValueList(ks, vs);
			}
			else if (json.wear.getKeys && json.wear.getValues) {	//结构体
				const ks2 = json.wear.getKeys();
				const vs2 = json.wear.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._wear.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		if (json.equip) {
			const ks: number[] = json.equip[0] || (json.equip.getKeys ? json.equip.getKeys() : null);	//对象可能是json或者结构体
			const vs: string[] = json.equip[1] || (json.equip.getValues ? json.equip.getValues() : null);
			if (ks && vs && ks.length === vs.length) {
				for (let i = 0, len = vs.length; i < len; i++) {
					this._equip.put(ks[i], Equip.create(vs[i]));
				}
			}
		}
		if (json.sortedEquipId) {
			this._sortedEquipId = json.sortedEquipId;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		//穿戴装备id( k-部位, v-装备id)
		{
			const ks = this._wear.getKeys();
			const vs = this._wear.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint8(ks[i]);
				byte.writeUint32(vs[i]);
			}
		}
		//已有装备
		{
			const ks = this._equip.getKeys();
			const vs = this._equip.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				vs[i].toBytes(byte);
			}
		}
		byte.writeUint32(this._sortedEquipId);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		//穿戴装备id( k-部位, v-装备id)
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint8();
				const v = byte.readUint32();
				this._wear.put(k, v);
			}
		}
		//已有装备
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = Equip.create();
				v.fromBytes(byte);
				this._equip.put(k, v);
			}
		}
		this._sortedEquipId = byte.readUint32();
		return this;
	}


	/**克隆*/
	public clone(): EquipManager {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = EquipManager.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = EquipManager.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];

			//穿戴装备id( k-部位, v-装备id)
			if (idx === E_EquipManager.WEAR) {
				const k: number = us[i + 1];
				const newv :number = us[i + 2];
				const oldv = this.putWear(k, newv);
				IAsync.dispatch(eventID, idx, k, newv, oldv);
				i += 3;
				continue;
			}

			//已有装备
			if (idx === E_EquipManager.EQUIP) {
				const k: number = us[i + 1];
				const ctrl: number = us[i + 2];
				if (ctrl === 0) {
					const oldv = this.removeEquip(k);
					if (oldv) {
						oldv.destroy()
					}
				}
				else if (ctrl === 1) {
					const newv = Equip.create(us[i + 3]);
					const oldv = this.putEquip(k, newv);
					if (oldv) {
						oldv.destroy()
					}
				}
				else {
					const curv = this.getEquip(k);
					if (curv) {
						curv.processUpdate(us[i + 3]);
					}
					else {
						console.error('EquipManager Equip is not exist when update! k = ' + k);
					}
				}
				IAsync.dispatch(eventID, idx, k, ctrl);
				i += ctrl === 0 ? 3 : 4;
				continue;
			}
			//排序好的装备id
			if (idx === E_EquipManager.SORTED_EQUIP_ID) {
				const oldv = this._sortedEquipId;
				this._sortedEquipId = us[i + 1];
				IAsync.dispatch(eventID, idx, this._sortedEquipId, oldv);
				i += 2;
				continue;
			}

			console.error('[Struct Data] can not find enum in EquipManager with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: EquipManager): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		//穿戴装备id( k-部位, v-装备id)
		{
			const idx = E_EquipManager.WEAR;
			const ks1 = this._wear.getKeys();
			const ks2 = other._wear.getKeys();
			const vs1 = this._wear.getValues();
			const vs2 = other._wear.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getWear(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getWear(k);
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

		//已有装备
		{
			const idx = E_EquipManager.EQUIP;
			const ks1 = this._equip.getKeys();
			const ks2 = other._equip.getKeys();
			const rs = MathUtils.intersectSortedArray(ks1, ks2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getEquip(k);
					const oldv = other.getEquip(k);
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
					const newv = this.getEquip(k);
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
		if (this._sortedEquipId !== other._sortedEquipId) {
			updates.push(E_EquipManager.SORTED_EQUIP_ID, this._sortedEquipId);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(EquipManager.TOTAL_EVENT_ID, this.getV(0));
	}

}
