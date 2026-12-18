
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormSummary } from '../../../core/models';

@Component({
  selector: 'app-campaign-table',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './campaign-table.component.html',
  styleUrls: ['./campaign-table.component.css']
})
export class CampaignTableComponent {

  @Input() campaigns: FormSummary[] = [];
  @Input() isAdmin = false;
  @Input() archivingFormId: string | number | null = null;
  @Input() deletingFormId: string | number | null = null;

  @Output() archive = new EventEmitter<FormSummary>();
  @Output() delete = new EventEmitter<FormSummary>();
  @Output() openPublicUrl = new EventEmitter<FormSummary>();
  @Output() copyPublicUrl = new EventEmitter<FormSummary>();

}